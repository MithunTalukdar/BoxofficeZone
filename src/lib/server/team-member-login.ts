import { randomBytes, randomUUID } from "crypto";
import { auth, prisma } from "@/lib/auth";
import { sendTeamMemberLoginInvite, sendTeamMemberAccessGranted } from "@/lib/server/invitation-emails";
import { getSiteUrl } from "@/lib/site-url";
import type { Festival, OrganizerRole, OrganizerTeamMember } from "@/generated/prisma/client";

const RESET_TOKEN_TTL_SECONDS = 3600;

function generateTempPassword() {
  return randomBytes(9).toString("base64url");
}

/**
 * Provisions login access for a Team & Roles member that doesn't have one yet
 * (teamMember.userId is null). Links an existing account with a matching
 * email, or creates a new one — either way the member is emailed how to get
 * in. Mirrors provisionJudgeLogin() exactly, except it sets no boolean on
 * User — team access is per-organizer and resolved via
 * OrganizerTeamMember.userId + the acting-context cookie, never a global flag.
 */
export async function provisionTeamMemberLogin(
  teamMember: OrganizerTeamMember,
  role: Pick<OrganizerRole, "name">,
  festival: Pick<Festival, "id" | "name" | "slug"> | null,
) {
  if (teamMember.status === "suspended") throw new Error("MEMBERSHIP_SUSPENDED");
  const existingUser = await prisma.user.findFirst({
    where: { email: { equals: teamMember.email, mode: "insensitive" } },
  });

  // A member with a real login is no longer merely "invited" — access checks
  // (requireOrganizerAccess, getActiveContext, layout.tsx's
  // hasOrganizerTeamAccess) all gate on status === "active", so provisioning
  // login must also activate them or they'd have credentials that lock them
  // out of their own dashboard. Never overrides an organizer's "suspended".

  if (existingUser?.id === teamMember.organizerId) throw new Error("OWNER_CANNOT_BE_TEAM_MEMBER");
  if (existingUser) {
    await prisma.organizerTeamMember.update({
      where: { id: teamMember.id },
      data: { userId: existingUser.id, acceptedAt: teamMember.acceptedAt ?? new Date(), status: "active" },
    });

    await sendTeamMemberAccessGranted({ teamMember, role, festival }).catch((err) =>
      console.error("Failed to send team member access granted email", err),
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
    await prisma.organizerTeamMember.update({
      where: { id: teamMember.id },
      data: { userId, acceptedAt: teamMember.acceptedAt ?? new Date(), status: "active" },
    });

    const resetToken = randomBytes(18).toString("base64url");
    await prisma.verification.create({
      data: {
        id: randomUUID(),
        identifier: `reset-password:${resetToken}`,
        value: userId,
        expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_SECONDS * 1000),
      },
    });
    const teamLoginUrl = festival
      ? `/festivals/${festival.slug}/login?intent=team&redirect=${encodeURIComponent("/organizer-dashboard")}`
      : "/reset-password";
    const resetUrl = `${getSiteUrl()}/api/auth/reset-password/${resetToken}?callbackURL=${encodeURIComponent(teamLoginUrl)}`;

    await sendTeamMemberLoginInvite({ teamMember, role, festival, resetUrl }).catch((err) =>
      console.error("Failed to send team member login invite email", err),
    );

    return { userId, linkedExisting: false as const };
  } catch (err) {
    console.error("Team member login provisioning post-signup steps failed, rolling back user:", err);
    await prisma.user.delete({ where: { id: userId } }).catch(() => {});
    throw err;
  }
}
