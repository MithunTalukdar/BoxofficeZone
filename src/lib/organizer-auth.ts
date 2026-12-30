import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth, prisma } from "@/lib/auth";
import { getActiveContext, hasTeamSelection, singleOrganizerMembership } from "@/lib/acting-context";
import { normalizePermissions, type PermissionArea, type PermissionLevel, type RolePermissions } from "@/lib/organizer-roles";

const LEVEL_RANK: Record<PermissionLevel, number> = { none: 0, view: 1, manage: 2 };

function meetsLevel(actual: PermissionLevel, minLevel: PermissionLevel) {
  return LEVEL_RANK[actual] >= LEVEL_RANK[minLevel];
}

const FULL_MANAGE_PERMISSIONS: RolePermissions = normalizePermissions({
  festivals: "manage", submissions: "manage", screening: "manage", results: "manage", judges: "manage",
  attendees: "manage", ticketing: "manage", finance: "manage", marketing: "manage", creative: "manage",
  team: "manage", integrations: "manage", settings: "manage",
});

// Permission-aware organizer gate — resolves the ACTING organizer (the
// session user themself if they own an organizer account, or the organizer
// they're acting on behalf of via an active Team & Roles membership) and
// checks that role's permission matrix for `area` against `minLevel`.
//
// This is additive to requireOrganizer(), which stays in place for owner-only
// routes (billing/upgrade, etc). Only applied so far to the routes this
// feature touches (judges, judging-form, roles, team-members, submissions) —
// see the plan for the broader rollout this intentionally defers.
export async function requireOrganizerAccess(area: PermissionArea, minLevel: PermissionLevel) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user) {
    return {
      session: null,
      organizerId: null as string | null,
      permissions: null as RolePermissions | null,
      isOwner: false,
      error: NextResponse.json(
        { error: { code: "UNAUTHENTICATED", message: "You must be signed in." } },
        { status: 401 },
      ),
    };
  }

  const context = await getActiveContext(session.user.id);
  const invalidTeam = context?.type !== "organizer-team" && await hasTeamSelection();

  let organizerId: string | null = null;
  let permissions: RolePermissions | null = null;
  let isOwner = false;

  if (context?.type === "organizer-team") {
    organizerId = context.organizerId;
    permissions = context.permissions;
  } else if (session.user.hasOrganizerAccount) {
    organizerId = session.user.id;
    permissions = FULL_MANAGE_PERMISSIONS;
    isOwner = !invalidTeam;
  } else {
    // No explicit team context and not an organizer owner — check for any
    // active team membership as a fallback so a team member who hasn't
    // picked a context yet (e.g. only ever belongs to one organizer) still
    // gets in.
    const member = !context && !invalidTeam ? await singleOrganizerMembership(session.user.id) : null;
    if (member) {
      organizerId = member.organizerId;
      permissions = normalizePermissions(member.role.permissions);
    }
  }

  if (session.user.suspended || invalidTeam || !organizerId || !permissions) {
    return {
      session: null,
      organizerId: null,
      permissions: null,
      isOwner: false,
      error: NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Organizer access required." } },
        { status: 403 },
      ),
    };
  }

  if (!meetsLevel(permissions[area], minLevel)) {
    return {
      session: null,
      organizerId: null,
      permissions: null,
      isOwner: false,
      error: NextResponse.json(
        { error: { code: "FORBIDDEN", message: "You don't have permission to do this." } },
        { status: 403 },
      ),
    };
  }

  return { session, organizerId, permissions, isOwner, error: null };
}

// Legacy personal and billing routes must never act on the signed-in user while
// they are working in a different team. Delegated routes use requireOrganizerAccess.
export async function requireOrganizer() {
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
  if (session.user.suspended || !session.user.hasOrganizerAccount || await hasTeamSelection()) {
    return {
      session: null,
      error: NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Organizer access required." } },
        { status: 403 },
      ),
    };
  }
  return { session, error: null };
}

// Contact lists and direct broadcasts remain owner-only. Never fall back
// to a different owner account while a team workspace is selected.
export async function requireOrganizerMailOwner() {
  return requireOrganizer();
}

// Gate for organizer features restricted to the Premium plan (Webhooks,
// Integrations). Mirrors the client-side lock in OrganizerDashboardClient so a
// downgraded or direct-API caller can't reach the tool.
export async function requireOrganizerPremium() {
  const result = await requireOrganizer();
  if (result.error) return result;

  const membership = (result.session!.user as { organizerMembership?: string }).organizerMembership;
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

// Gate for organizer features restricted to Pro and above (Audience Voting).
// Mirrors the client-side lock in OrgManageVotingPanel so a downgraded or
// direct-API caller can't reach the tool.
export async function requireOrganizerProOrAbove() {
  const result = await requireOrganizer();
  if (result.error) return result;

  const membership = (result.session!.user as { organizerMembership?: string }).organizerMembership;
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

type OrganizerProAccessResult =
  | { error: NextResponse; organizerId: null; permissions: null; isOwner: false }
  | { error: null; organizerId: string; permissions: RolePermissions; isOwner: boolean };

// A delegated tool uses the acting organizer's plan and the member's current role.
export async function requireOrganizerProAccess(area: PermissionArea, level: PermissionLevel): Promise<OrganizerProAccessResult> {
  const access = await requireOrganizerAccess(area, level);
  if (access.error) return { error: access.error, organizerId: null, permissions: null, isOwner: false };
  const owner = await prisma.user.findUnique({
    where: { id: access.organizerId }, select: { organizerMembership: true },
  });
  if (owner?.organizerMembership !== "pro" && owner?.organizerMembership !== "premium") {
    return {
      organizerId: null,
      permissions: null,
      isOwner: false,
      error: NextResponse.json(
        { error: { code: "PRO_REQUIRED", message: "This feature requires an organizer Pro or Premium plan." } },
        { status: 403 },
      ),
    };
  }
  return { organizerId: access.organizerId, permissions: access.permissions, isOwner: access.isOwner, error: null };
}

// A delegated publisher uses the organizer's plan and the member's current role.
export async function requireResultsAccess(level: "view" | "manage") {
  const result = await requireOrganizerProAccess("results", level);
  if (result.error) return { organizerId: null, error: result.error };
  return { organizerId: result.organizerId, error: null };
}

export async function getOrganizerFestival(organizerId: string) {
  return prisma.festival.findFirst({
    where: { organizerId },
    orderBy: { createdAt: "asc" },
  });
}

export function toDateOrNull(value: string | null | undefined) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}
