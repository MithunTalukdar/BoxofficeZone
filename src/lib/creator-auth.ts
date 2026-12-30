import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth, prisma } from "@/lib/auth";
import { getActiveContext, hasTeamSelection } from "@/lib/acting-context";
import {
  FULL_CREATOR_PERMISSIONS,
  meetsCreatorLevel,
  type CreatorPermissionArea,
  type CreatorRolePermissions,
  type PermissionLevel,
} from "@/lib/creator-roles";

export type ActingCreator = { id: string; email: string; name: string; creatorMembership: string | undefined };

// Permission-aware creator gate — resolves the ACTING creator (the session
// user themself, or the creator whose workspace they're working in through an
// active Team & Roles membership) and checks that role's permission matrix for
// `area` against `minLevel`. Callers must scope their queries by the returned
// `creatorId` (and use `creator.email` / `creator.creatorMembership` rather
// than the session's) or a team member would read/write their own data
// instead of the creator's. `minLevel: "none"` means "any acting member of the
// workspace" (used by read-only status endpoints every member needs).
//
// requireCreator() stays in place for routes that are always about the
// signed-in person's own account (billing/membership purchases, inbox,
// support, password/2FA).
export async function requireCreatorAccess(area: CreatorPermissionArea, minLevel: PermissionLevel) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user) {
    return {
      session: null,
      creatorId: null as string | null,
      creator: null as ActingCreator | null,
      permissions: null as CreatorRolePermissions | null,
      isTeamMember: false,
      error: NextResponse.json(
        { error: { code: "UNAUTHENTICATED", message: "You must be signed in." } },
        { status: 401 },
      ),
    };
  }

  const context = await getActiveContext(session.user.id);
  const invalidTeam = context?.type !== "creator-team" && await hasTeamSelection();
  const isTeamMember = context?.type === "creator-team";
  const creatorId = context?.type === "creator-team" ? context.creatorId : session.user.id;
  const permissions = context?.type === "creator-team" ? context.permissions : FULL_CREATOR_PERMISSIONS;

  if (session.user.suspended || invalidTeam || !meetsCreatorLevel(permissions[area], minLevel)) {
    return {
      session: null,
      creatorId: null as string | null,
      creator: null as ActingCreator | null,
      permissions: null as CreatorRolePermissions | null,
      isTeamMember,
      error: NextResponse.json(
        { error: { code: "FORBIDDEN", message: "You don't have permission to do this." } },
        { status: 403 },
      ),
    };
  }

  let creator: ActingCreator;
  if (context?.type === "creator-team") {
    const owner = await prisma.user.findUnique({
      where: { id: creatorId },
      select: { id: true, email: true, name: true, creatorMembership: true },
    });
    if (!owner) {
      return {
        session: null,
        creatorId: null as string | null,
        creator: null as ActingCreator | null,
        permissions: null as CreatorRolePermissions | null,
        isTeamMember,
        error: NextResponse.json({ error: { code: "NOT_FOUND", message: "Creator account not found." } }, { status: 404 }),
      };
    }
    creator = { id: owner.id, email: owner.email, name: owner.name, creatorMembership: owner.creatorMembership ?? undefined };
  } else {
    creator = {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      creatorMembership: (session.user as { creatorMembership?: string }).creatorMembership,
    };
  }

  return { session, creatorId: creatorId as string | null, creator: creator as ActingCreator | null, permissions: permissions as CreatorRolePermissions | null, isTeamMember, error: null };
}

// requireCreatorAccess() + the ACTING creator's plan must be Premium (Webhooks,
// Integrations). Checked against the creator's plan, not the team member's own.
export async function requireCreatorPremiumAccess(area: CreatorPermissionArea, minLevel: PermissionLevel) {
  const result = await requireCreatorAccess(area, minLevel);
  if (result.error) return result;

  if (result.creator!.creatorMembership !== "premium") {
    return {
      ...result,
      session: null,
      creatorId: null as string | null,
      creator: null as ActingCreator | null,
      permissions: null as CreatorRolePermissions | null,
      error: NextResponse.json(
        { error: { code: "PREMIUM_REQUIRED", message: "This feature is available on the Premium plan. Upgrade to Premium to use it." } },
        { status: 403 },
      ),
    };
  }
  return result;
}

// requireCreatorAccess() + the ACTING creator's plan must be Pro or Premium.
export async function requireCreatorProAccess(area: CreatorPermissionArea, minLevel: PermissionLevel) {
  const result = await requireCreatorAccess(area, minLevel);
  if (result.error) return result;

  const membership = result.creator!.creatorMembership;
  if (membership !== "pro" && membership !== "premium") {
    return {
      ...result,
      session: null,
      creatorId: null as string | null,
      creator: null as ActingCreator | null,
      permissions: null as CreatorRolePermissions | null,
      error: NextResponse.json(
        { error: { code: "PRO_REQUIRED", message: "This feature is available on the Pro plan and above. Upgrade your plan to use it." } },
        { status: 403 },
      ),
    };
  }
  return result;
}

export async function requireCreator() {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user) {
    return {
      session: null,
      error: NextResponse.json(
        { error: { code: "UNAUTHENTICATED", message: "You must be signed in." } },
        { status: 401 },
      ),
    };
  }
  if (session.user.suspended || await hasTeamSelection()) {
    return { session: null, error: NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Switch to your creator account to access this area." } },
      { status: 403 },
    ) };
  }
  return { session, error: null };
}

// Gate for creator features restricted to the Premium plan (Webhooks,
// Integrations). Mirrors the client-side lock in CreatorDashboardClient so a
// downgraded or direct-API caller can't reach the tool.
export async function requireCreatorPremium() {
  const result = await requireCreator();
  if (result.error) return result;

  const membership = (result.session!.user as { creatorMembership?: string }).creatorMembership;
  if (membership !== "premium") {
    return {
      session: null,
      error: NextResponse.json(
        { error: { code: "PREMIUM_REQUIRED", message: "This feature is available on the Premium plan. Upgrade to Premium to use it." } },
        { status: 403 },
      ),
    };
  }
  return result;
}

// Gate for creator features restricted to Pro and above (Project Password
// Protection, Custom Email Templates).
export async function requireCreatorProOrAbove() {
  const result = await requireCreator();
  if (result.error) return result;

  const membership = (result.session!.user as { creatorMembership?: string }).creatorMembership;
  if (membership !== "pro" && membership !== "premium") {
    return {
      session: null,
      error: NextResponse.json(
        { error: { code: "PRO_REQUIRED", message: "This feature is available on the Pro plan and above. Upgrade your plan to use it." } },
        { status: 403 },
      ),
    };
  }
  return result;
}
