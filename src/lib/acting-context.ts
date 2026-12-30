import { cookies } from "next/headers";
import { prisma } from "@/lib/auth";
import { normalizePermissions, type RolePermissions } from "@/lib/organizer-roles";
import { normalizeCreatorPermissions, type CreatorRolePermissions } from "@/lib/creator-roles";

export const ACTING_CONTEXT_COOKIE = "boz-context";

export type ActingContext =
  | { type: "creator" }
  | { type: "creator-team"; creatorId: string; teamMemberId: string; permissions: CreatorRolePermissions }
  | { type: "organizer-owner"; organizerId: string }
  | { type: "organizer-team"; organizerId: string; teamMemberId: string; permissions: RolePermissions; roleName: string }
  | { type: "judge"; judgeId: string; festivalId: string }
  | { type: "admin" };

type StoredContext =
  | { type: "creator" }
  | { type: "creator-team"; teamMemberId: string }
  | { type: "organizer-owner" }
  | { type: "organizer-team"; teamMemberId: string }
  | { type: "judge"; judgeId: string }
  | { type: "admin" };

function isStoredContext(value: unknown): value is StoredContext {
  if (!value || typeof value !== "object") return false;
  const type = (value as Record<string, unknown>).type;
  if (type === "creator" || type === "organizer-owner" || type === "admin") return true;
  if (type === "organizer-team" || type === "creator-team") return typeof (value as Record<string, unknown>).teamMemberId === "string";
  if (type === "judge") return typeof (value as Record<string, unknown>).judgeId === "string";
  return false;
}

// Reads the acting-context cookie and re-validates it against the DB for the
// given user on every call — the cookie only ever carries an id, never trusted
// permissions/ownership, so it can't be spoofed into acting as someone else.
// A stale team cookie must not silently select another tenant or the owner's account.
export async function hasTeamSelection() {
  const raw = (await cookies()).get(ACTING_CONTEXT_COOKIE)?.value;
  if (!raw) return false;
  try {
    const stored: unknown = JSON.parse(raw);
    return !isStoredContext(stored) || stored.type === "creator-team" || stored.type === "organizer-team";
  } catch {
    return true;
  }
}

export async function singleOrganizerMembership(userId: string) {
  const members = await prisma.organizerTeamMember.findMany({
    where: { userId, status: "active", organizer: { suspended: false, deletionScheduledAt: null } },
    include: { role: true },
    take: 2,
  });
  const member = members[0];
  return members.length === 1 && member.role.organizerId === member.organizerId ? member : null;
}

export async function getActiveContext(userId: string): Promise<ActingContext | null> {
  const store = await cookies();
  const raw = store.get(ACTING_CONTEXT_COOKIE)?.value;
  if (!raw) return null;

  let stored: unknown;
  try {
    stored = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isStoredContext(stored)) return null;

  if (stored.type === "creator" || stored.type === "admin") {
    return stored;
  }

  if (stored.type === "creator-team") {
    const member = await prisma.creatorTeamMember.findFirst({
      where: { id: stored.teamMemberId, userId, status: "active", creator: { suspended: false, deletionScheduledAt: null } },
      include: { role: true },
    });
    if (!member || member.role.creatorId !== member.creatorId) return null;
    return {
      type: "creator-team",
      creatorId: member.creatorId,
      teamMemberId: member.id,
      permissions: normalizeCreatorPermissions(member.role.permissions),
    };
  }

  if (stored.type === "organizer-owner") {
    return { type: "organizer-owner", organizerId: userId };
  }

  if (stored.type === "organizer-team") {
    const member = await prisma.organizerTeamMember.findFirst({
      where: { id: stored.teamMemberId, userId, status: "active", organizer: { suspended: false, deletionScheduledAt: null } },
      include: { role: true },
    });
    if (!member || member.role.organizerId !== member.organizerId) return null;
    return {
      type: "organizer-team",
      organizerId: member.organizerId,
      teamMemberId: member.id,
      permissions: normalizePermissions(member.role.permissions),
      roleName: member.role.name,
    };
  }

  if (stored.type === "judge") {
    const judge = await prisma.judge.findFirst({ where: { id: stored.judgeId, userId, isActive: true } });
    if (!judge) return null;
    return { type: "judge", judgeId: judge.id, festivalId: judge.festivalId };
  }

  return null;
}
