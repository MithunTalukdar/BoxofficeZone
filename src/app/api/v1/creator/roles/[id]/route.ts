import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { CREATOR_PERMISSION_AREAS, PERMISSION_LEVELS, normalizeCreatorPermissions } from "@/lib/creator-roles";

const permissionsSchema = z.object(
  Object.fromEntries(CREATOR_PERMISSION_AREAS.map(a => [a.id, z.enum(PERMISSION_LEVELS.map(l => l.id) as [string, ...string[]])])),
);

const bodySchema = z.object({
  name: z.string().trim().min(1).optional(),
  permissions: permissionsSchema.optional(),
});

async function findOwned(id: string, creatorId: string) {
  const role = await prisma.creatorRole.findUnique({ where: { id } });
  if (!role || role.creatorId !== creatorId) return null;
  return role;
}

async function requireOwner() {
  const result = await requireCreatorAccess("team", "manage");
  if (result.error) return result;
  if (result.isTeamMember) {
    return {
      ...result,
      error: NextResponse.json({ error: { code: "FORBIDDEN", message: "Only the account owner can change roles." } }, { status: 403 }),
    };
  }
  return result;
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { creatorId, error } = await requireOwner();
  if (error) return error;

  const { id } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const existing = await findOwned(id, creatorId!);
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Role not found." } }, { status: 404 });
  }

  if (parsed.data.name !== undefined) {
    const nameTaken = await prisma.creatorRole.findFirst({
      where: { creatorId: creatorId!, name: { equals: parsed.data.name, mode: "insensitive" }, id: { not: id } },
    });
    if (nameTaken) {
      return NextResponse.json({ error: { code: "NAME_TAKEN", message: "A role with this name already exists." } }, { status: 409 });
    }
  }

  const updated = await prisma.creatorRole.update({
    where: { id },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.permissions !== undefined ? { permissions: normalizeCreatorPermissions(parsed.data.permissions) } : {}),
    },
  });

  return NextResponse.json({ data: updated });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { creatorId, error } = await requireOwner();
  if (error) return error;

  const { id } = await params;
  const existing = await findOwned(id, creatorId!);
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Role not found." } }, { status: 404 });
  }

  const teamMemberCount = await prisma.creatorTeamMember.count({ where: { roleId: id } });
  if (teamMemberCount > 0) {
    return NextResponse.json(
      { error: { code: "ROLE_IN_USE", message: "Reassign team members before deleting this role." } },
      { status: 400 },
    );
  }

  await prisma.creatorRole.delete({ where: { id } });
  return NextResponse.json({ data: { id } });
}
