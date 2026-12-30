import { creatorPermissionsWithin, normalizeCreatorPermissions } from "@/lib/creator-roles";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { sendCreatorTeamMemberLoginInvite } from "@/lib/server/invitation-emails";
import { createTeamLoginResetUrl, getCreatorWorkspace, provisionCreatorTeamMemberLogin } from "@/lib/server/creator-team-member-login";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { creatorId, permissions, error } = await requireCreatorAccess("team", "manage");
  if (error) return error;

  const { id } = await params;
  const teamMember = await prisma.creatorTeamMember.findUnique({
    where: { id },
    include: { role: { select: { id: true, name: true, permissions: true } } },
  });
  if (!teamMember || teamMember.creatorId !== creatorId) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Team member not found." } }, { status: 404 });
  }
  if (teamMember && (teamMember.status === "suspended" || !creatorPermissionsWithin(permissions!, normalizeCreatorPermissions(teamMember.role.permissions)))) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "You cannot grant or manage access beyond your role." } }, { status: 403 });
  }

  const workspace = await getCreatorWorkspace(creatorId!);
  if (!workspace) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Creator account not found." } }, { status: 404 });
  }

  // Already has a login — treat this as a resend rather than re-signup.
  if (teamMember.userId) {
    const user = await prisma.user.findUnique({ where: { id: teamMember.userId } });
    if (!user || user.suspended || user.deletionScheduledAt || user.email.toLowerCase() !== teamMember.email.trim().toLowerCase()) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Linked account not found." } }, { status: 404 });
    }

    const resetUrl = await createTeamLoginResetUrl(user.id, workspace.username);
    await sendCreatorTeamMemberLoginInvite({
      teamMember,
      role: teamMember.role,
      creatorName: workspace.name,
      creatorUsername: workspace.username,
      resetUrl,
    }).catch((err) => console.error("Failed to resend creator team member login invite email", err));

    return NextResponse.json({ data: { id, userId: user.id, resent: true } });
  }

  try {
    const result = await provisionCreatorTeamMemberLogin(teamMember, teamMember.role, workspace);
    return NextResponse.json({ data: { id, ...result } }, { status: result.linkedExisting ? 200 : 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "OWNER_CANNOT_BE_TEAM_MEMBER") {
      return NextResponse.json({ error: { code: "OWNER_EMAIL", message: "That's the account owner's email — the owner already has full access." } }, { status: 409 });
    }
    console.error("Creator team member invite-login failed:", err);
    return NextResponse.json(
      { error: { code: "INVITE_FAILED", message: "Something went wrong creating the team member's login. Please try again." } },
      { status: 500 },
    );
  }
}
