import { creatorPermissionsWithin, normalizeCreatorPermissions } from "@/lib/creator-roles";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { sendCreatorTeamMemberInvitation } from "@/lib/server/invitation-emails";
import { getCreatorWorkspace } from "@/lib/server/creator-team-member-login";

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

  try {
    await sendCreatorTeamMemberInvitation({ teamMember, role: teamMember.role, creatorName: workspace.name });
  } catch (err) {
    console.error("Failed to resend creator team member invitation email", err);
    return NextResponse.json({ error: { code: "SEND_FAILED", message: "Couldn't send the invitation email. Please try again." } }, { status: 502 });
  }

  return NextResponse.json({ data: { id } });
}
