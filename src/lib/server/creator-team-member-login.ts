import { randomBytes, randomUUID } from "crypto";
import { auth, prisma } from "@/lib/auth";
import { sendCreatorTeamMemberLoginInvite, sendCreatorTeamMemberAccessGranted, getCreatorTeamLoginPath } from "@/lib/server/invitation-emails";
import { getSiteUrl } from "@/lib/site-url";
import type { CreatorRole, CreatorTeamMember } from "@/generated/prisma/client";

const RESET_TOKEN_TTL_SECONDS = 3600;

function generateTempPassword() {
  return randomBytes(9).toString("base64url");
}

export type CreatorWorkspace = { id: string; name: string; username: string | null };

export async function getCreatorWorkspace(creatorId: string): Promise<CreatorWorkspace | null> {
  const user = await prisma.user.findUnique({
    where: { id: creatorId },
    select: { id: true, name: true, creatorProfile: { select: { username: true } } },
  });
  if (!user) return null;
  return { id: user.id, name: user.name, username: user.creatorProfile?.username ?? null };
}

// One-time link that lets the invitee set their own password, landing back on
// the creator's team login page.
export async function createTeamLoginResetUrl(userId: string, creatorUsername: string | null) {
  const resetToken = randomBytes(18).toString("base64url");
  await prisma.verification.create({
    data: {
      id: randomUUID(),
      identifier: `reset-password:${resetToken}`,
      value: userId,
      expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_SECONDS * 1000),
    },
  });
  return `${getSiteUrl()}/api/auth/reset-password/${resetToken}?callbackURL=${encodeURIComponent(creatorUsername ? getCreatorTeamLoginPath(creatorUsername) : "/reset-password")}`;
}

/**
 * Provisions login access for a creator Team & Roles member that doesn't have
 * one yet (teamMember.userId is null). Links an existing account with a
 * matching email, or creates a new one — either way the member is emailed how
 * to get in. Mirrors provisionTeamMemberLogin() for organizers: team access is
 * per-creator and resolved via CreatorTeamMember.userId + the acting-context
 * cookie, never a global flag on User.
 */
export async function provisionCreatorTeamMemberLogin(
  teamMember: CreatorTeamMember,
  role: Pick<CreatorRole, "name">,
  workspace: CreatorWorkspace,
) {
  if (teamMember.status === "suspended") throw new Error("MEMBERSHIP_SUSPENDED");
  const existingUser = await prisma.user.findFirst({
    where: { email: { equals: teamMember.email, mode: "insensitive" } },
  });

  // Provisioning a login also activates the member — access checks gate on
  // status === "active". Never overrides a "suspended" set by the creator.

  if (existingUser) {
    // The workspace owner can't also be their own team member.
    if (existingUser.id === workspace.id) {
      throw new Error("OWNER_CANNOT_BE_TEAM_MEMBER");
    }
    await prisma.creatorTeamMember.update({
      where: { id: teamMember.id },
      data: { userId: existingUser.id, acceptedAt: teamMember.acceptedAt ?? new Date(), status: "active" },
    });

    await sendCreatorTeamMemberAccessGranted({ teamMember, role, creatorName: workspace.name, creatorUsername: workspace.username }).catch((err) =>
      console.error("Failed to send creator team member access granted email", err),
    );

    return { userId: existingUser.id, linkedExisting: true as const };
  }

  const tempPassword = generateTempPassword();
  const signUpResult = await auth.api.signUpEmail({
    body: { name: teamMember.name, email: teamMember.email, password: tempPassword } as never,
  });
  const userId = (signUpResult as { user: { id: string } }).user.id;

  try {
    await prisma.user.update({ where: { id: userId }, data: { emailVerified: true } });
    await prisma.creatorTeamMember.update({
      where: { id: teamMember.id },
      data: { userId, acceptedAt: teamMember.acceptedAt ?? new Date(), status: "active" },
    });

    const resetUrl = await createTeamLoginResetUrl(userId, workspace.username);

    await sendCreatorTeamMemberLoginInvite({
      teamMember,
      role,
      creatorName: workspace.name,
      creatorUsername: workspace.username,
      resetUrl,
    }).catch((err) => console.error("Failed to send creator team member login invite email", err));

    return { userId, linkedExisting: false as const };
  } catch (err) {
    console.error("Creator team member login provisioning post-signup steps failed, rolling back user:", err);
    await prisma.user.delete({ where: { id: userId } }).catch(() => {});
    throw err;
  }
}
