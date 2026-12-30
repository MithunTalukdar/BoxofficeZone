import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizer } from "@/lib/organizer-auth";
import { PERMISSION_AREAS, PERMISSION_LEVELS, normalizePermissions } from "@/lib/organizer-roles";

const permissionsSchema = z.object(
  Object.fromEntries(PERMISSION_AREAS.map(a => [a.id, z.enum(PERMISSION_LEVELS.map(l => l.id) as [string, ...string[]])])),
);

const bodySchema = z.object({
  name: z.string().min(1).optional(),
  permissions: permissionsSchema.optional(),
});

async function findOwned(id: string, organizerId: string) {
  const role = await prisma.organizerRole.findUnique({ where: { id } });
  if (!role || role.organizerId !== organizerId) return null;
  return role;
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const { id } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const existing = await findOwned(id, session!.user.id);
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Role not found." } }, { status: 404 });
  }

  if (parsed.data.name !== undefined) {
    const nameTaken = await prisma.organizerRole.findFirst({
      where: { organizerId: session!.user.id, name: { equals: parsed.data.name, mode: "insensitive" }, id: { not: id } },
    });
    if (nameTaken) {
      return NextResponse.json({ error: { code: "NAME_TAKEN", message: "A role with this name already exists." } }, { status: 409 });
    }
  }

  const updated = await prisma.organizerRole.update({
    where: { id },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.permissions !== undefined ? { permissions: normalizePermissions(parsed.data.permissions) } : {}),
    },
  });

  return NextResponse.json({ data: updated });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const { id } = await params;
  const existing = await findOwned(id, session!.user.id);
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Role not found." } }, { status: 404 });
  }

  const teamMemberCount = await prisma.organizerTeamMember.count({ where: { roleId: id } });
  if (teamMemberCount > 0) {
    return NextResponse.json(
      { error: { code: "ROLE_IN_USE", message: "Reassign team members before deleting this role." } },
      { status: 400 },
    );
  }

  await prisma.organizerRole.delete({ where: { id } });
  return NextResponse.json({ data: { id } });
}
