import { organizerPermissionsWithin, normalizePermissions } from "@/lib/organizer-roles";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";
import { sendTeamMemberInvitation } from "@/lib/server/invitation-emails";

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
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "No festival found for this organizer." } }, { status: 404 });
  }

  try {
    await sendTeamMemberInvitation({ teamMember, role: teamMember.role, festival });
  } catch (err) {
    console.error("Failed to resend team member invitation email", err);
    return NextResponse.json({ error: { code: "SEND_FAILED", message: "Couldn't send the invitation email. Please try again." } }, { status: 502 });
  }

  return NextResponse.json({ data: { id } });
}
