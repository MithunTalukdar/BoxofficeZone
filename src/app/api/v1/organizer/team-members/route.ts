import { organizerPermissionsWithin, normalizePermissions } from "@/lib/organizer-roles";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";
import { sendTeamMemberInvitation } from "@/lib/server/invitation-emails";
import { provisionTeamMemberLogin } from "@/lib/server/team-member-login";

export async function GET() {
  const { organizerId, error } = await requireOrganizerAccess("team", "view");
  if (error) return error;

  const teamMembers = await prisma.organizerTeamMember.findMany({
    where: { organizerId: organizerId! },
    include: { role: { select: { id: true, name: true } } },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ data: teamMembers.map((m) => ({ ...m, hasLogin: !!m.userId })) });
}

const bodySchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  roleId: z.string().min(1),
});

export async function POST(request: Request) {
  const { organizerId, permissions, error } = await requireOrganizerAccess("team", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const role = await prisma.organizerRole.findUnique({ where: { id: parsed.data.roleId } });
  if (!role || role.organizerId !== organizerId) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Role not found." } }, { status: 404 });
  }

  if (!organizerPermissionsWithin(permissions!, normalizePermissions(role.permissions))) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "You cannot grant or manage access beyond your role." } }, { status: 403 });
  }

  const owner = await prisma.user.findUnique({ where: { id: organizerId! }, select: { email: true } });
  if (owner?.email.toLowerCase() === parsed.data.email.toLowerCase()) {
    return NextResponse.json({ error: { code: "OWNER_EMAIL", message: "The owner already has full access." } }, { status: 409 });
  }

  const existing = await prisma.organizerTeamMember.findFirst({
    where: { organizerId: organizerId!, email: { equals: parsed.data.email, mode: "insensitive" } },
  });
  if (existing) {
    return NextResponse.json({ error: { code: "EMAIL_TAKEN", message: "A team member with this email already exists." } }, { status: 409 });
  }

  const teamMember = await prisma.organizerTeamMember.create({
    data: {
      organizerId: organizerId!,
      roleId: role.id,
      name: parsed.data.name,
      email: parsed.data.email,
      status: "invited",
    },
    include: { role: { select: { id: true, name: true } } },
  });

  const festival = await getOrganizerFestival(organizerId!);
  if (festival) {
    sendTeamMemberInvitation({ teamMember, role, festival }).catch((err) =>
      console.error("Failed to send team member invitation email", err),
    );
  }

  const provisioned = await provisionTeamMemberLogin(teamMember, role, festival).catch((err) => {
    console.error("Failed to auto-provision team member login", err);
    return null;
  });

  return NextResponse.json({ data: { ...teamMember, hasLogin: !!provisioned } }, { status: 201 });
}
