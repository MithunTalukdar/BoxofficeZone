import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth, prisma } from "@/lib/auth";

type AdminSessionUser = { suspended?: boolean; isAdmin?: boolean; isSuperAdmin?: boolean; adminRoleId?: string | null };

const forbidden = (message: string) =>
  NextResponse.json({ error: { code: "FORBIDDEN", message } }, { status: 403 });

export async function requireAdmin() {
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
  if (session.user.suspended || !(session.user as AdminSessionUser).isAdmin) {
    return { session: null, error: forbidden("Admin access required.") };
  }
  return { session, error: null };
}

// Only superadmins can create/edit admin roles or assign them to accounts —
// that's the privilege-escalation boundary, so it never goes through the
// per-channel permission system below.
export async function requireSuperAdmin() {
  const { session, error } = await requireAdmin();
  if (error) return { session, error };
  if (!(session!.user as AdminSessionUser).isSuperAdmin) {
    return { session: null, error: forbidden("Superadmin access required.") };
  }
  return { session, error: null };
}

export type ChannelAction = "view" | "edit" | "delete";

/**
 * Gates access to one admin nav "channel" (e.g. "users", "festivals").
 * Superadmins and legacy admins (isAdmin=true, no role assigned — accounts
 * promoted before the role system existed) always pass. Role-restricted
 * admins are checked against their AdminRolePermission row for that channel.
 */
export async function requireChannelPermission(channel: import("@/app/admin/components/types").AdminNavSection, action: ChannelAction) {
  const { session, error } = await requireAdmin();
  if (error) return { session, error };
  const user = session!.user as AdminSessionUser;
  if (user.isSuperAdmin || !user.adminRoleId) return { session, error: null };

  const perm = await prisma.adminRolePermission.findUnique({
    where: { roleId_channel: { roleId: user.adminRoleId, channel } },
  });
  const allowed = perm?.canView ? (action === "view" ? perm.canView : action === "edit" ? perm.canEdit : perm.canDelete) : false;
  if (!allowed) {
    return { session: null, error: forbidden("You don't have permission to do this.") };
  }
  return { session, error: null };
}
