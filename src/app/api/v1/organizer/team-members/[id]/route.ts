import { organizerPermissionsWithin, normalizePermissions } from "@/lib/organizer-roles";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";

const bodySchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  roleId: z.string().min(1).optional(),
  status: z.enum(["invited", "active", "suspended"]).optional(),
});

async function findOwned(id: string, organizerId: string) {
  const teamMember = await prisma.organizerTeamMember.findUnique({ where: { id }, include: { role: true } });
  if (!teamMember || teamMember.organizerId !== organizerId) return null;
  return teamMember;
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, organizerId, permissions, error } = await requireOrganizerAccess("team", "manage");
  if (error) return error;

  const { id } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const existing = await findOwned(id, organizerId!);
  if (existing && (existing.userId === session!.user.id || !organizerPermissionsWithin(permissions!, normalizePermissions(existing.role.permissions)))) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "You cannot grant or manage access beyond your role." } }, { status: 403 });
  }
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Team member not found." } }, { status: 404 });
  }

  if (parsed.data.roleId !== undefined) {
    const role = await prisma.organizerRole.findUnique({ where: { id: parsed.data.roleId } });
    if (role && !organizerPermissionsWithin(permissions!, normalizePermissions(role.permissions))) {
      return NextResponse.json({ error: { code: "FORBIDDEN", message: "You cannot grant or manage access beyond your role." } }, { status: 403 });
    }
    if (!role || role.organizerId !== organizerId) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Role not found." } }, { status: 404 });
    }
  }

  if (parsed.data.email !== undefined) {
    if (existing.userId && parsed.data.email.toLowerCase() !== existing.email.toLowerCase()) {
      return NextResponse.json({ error: { code: "LINKED_ACCOUNT", message: "Remove this member and invite the new address separately." } }, { status: 409 });
    }
    const emailTaken = await prisma.organizerTeamMember.findFirst({
      where: { organizerId: organizerId!, email: { equals: parsed.data.email, mode: "insensitive" }, id: { not: id } },
    });
    if (emailTaken) {
      return NextResponse.json({ error: { code: "EMAIL_TAKEN", message: "A team member with this email already exists." } }, { status: 409 });
    }
  }

  const updated = await prisma.organizerTeamMember.update({
    where: { id },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.email !== undefined ? { email: parsed.data.email } : {}),
      ...(parsed.data.roleId !== undefined ? { roleId: parsed.data.roleId } : {}),
      ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
    },
    include: { role: { select: { id: true, name: true } } },
  });

  return NextResponse.json({ data: updated });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, organizerId, permissions, error } = await requireOrganizerAccess("team", "manage");
  if (error) return error;

  const { id } = await params;
  const existing = await findOwned(id, organizerId!);
  if (existing && (existing.userId === session!.user.id || !organizerPermissionsWithin(permissions!, normalizePermissions(existing.role.permissions)))) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "You cannot grant or manage access beyond your role." } }, { status: 403 });
  }
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Team member not found." } }, { status: 404 });
  }

  await prisma.organizerTeamMember.delete({ where: { id } });
  return NextResponse.json({ data: { id } });
}
