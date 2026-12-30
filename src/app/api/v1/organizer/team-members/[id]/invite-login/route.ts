import { organizerPermissionsWithin, normalizePermissions } from "@/lib/organizer-roles";
import { NextResponse } from "next/server";
import { randomBytes, randomUUID } from "crypto";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";
import { sendTeamMemberLoginInvite } from "@/lib/server/invitation-emails";
import { getSiteUrl } from "@/lib/site-url";
import { provisionTeamMemberLogin } from "@/lib/server/team-member-login";

const RESET_TOKEN_TTL_SECONDS = 3600;

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, permissions, error } = await requireOrganizerAccess("team", "manage");
  if (error) return error;

  const { id } = await params;
  const teamMember = await prisma.organizerTeamMember.findUnique({
    where: { id },
    include: { role: { select: { id: true, name: true, permissions: true } } },
  });
  if (!teamMember || teamMember.organizerId !== organizerId) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Team member not found." } }, { status: 404 });
  }
  if (teamMember && (teamMember.status === "suspended" || !organizerPermissionsWithin(permissions!, normalizePermissions(teamMember.role.permissions)))) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "You cannot grant or manage access beyond your role." } }, { status: 403 });
  }

  const festival = await getOrganizerFestival(organizerId!);

  // Already has a login — treat this as a resend rather than re-signup.
  if (teamMember.userId) {
    const user = await prisma.user.findUnique({ where: { id: teamMember.userId } });
    if (!user || user.suspended || user.deletionScheduledAt || user.email.toLowerCase() !== teamMember.email.trim().toLowerCase()) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Linked account not found." } }, { status: 404 });
    }

    const resetToken = randomBytes(18).toString("base64url");
    await prisma.verification.create({
      data: {
        id: randomUUID(),
        identifier: `reset-password:${resetToken}`,
        value: user.id,
        expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_SECONDS * 1000),
      },
    });
    const teamLoginUrl = festival
      ? `/festivals/${festival.slug}/login?intent=team&redirect=${encodeURIComponent("/organizer-dashboard")}`
      : "/reset-password";
    const resetUrl = `${getSiteUrl()}/api/auth/reset-password/${resetToken}?callbackURL=${encodeURIComponent(teamLoginUrl)}`;

    await sendTeamMemberLoginInvite({ teamMember, role: teamMember.role, festival, resetUrl }).catch((err) =>
      console.error("Failed to resend team member login invite email", err),
    );

    return NextResponse.json({ data: { id, userId: user.id, resent: true } });
  }

  try {
    const result = await provisionTeamMemberLogin(teamMember, teamMember.role, festival);
    return NextResponse.json({ data: { id, ...result } }, { status: result.linkedExisting ? 200 : 201 });
  } catch (err) {
    console.error("Team member invite-login failed:", err);
    return NextResponse.json(
      { error: { code: "INVITE_FAILED", message: "Something went wrong creating the team member's login. Please try again." } },
      { status: 500 },
    );
  }
}
