import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { creatorPermissionsWithin, normalizeCreatorPermissions } from "@/lib/creator-roles";

const bodySchema = z.object({
  name: z.string().trim().min(1).optional(),
  email: z.string().trim().email().optional(),
  roleId: z.string().min(1).optional(),
  status: z.enum(["invited", "active", "suspended"]).optional(),
});

async function findOwned(id: string, creatorId: string) {
  const teamMember = await prisma.creatorTeamMember.findUnique({ where: { id }, include: { role: true } });
  if (!teamMember || teamMember.creatorId !== creatorId) return null;
  return teamMember;
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { creatorId, permissions, isTeamMember, session, error } = await requireCreatorAccess("team", "manage");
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
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Team member not found." } }, { status: 404 });
  }

  if (isTeamMember) {
    // Can't touch your own membership, or anyone holding more access than you.
    if (existing.userId === session!.user.id) {
      return NextResponse.json({ error: { code: "FORBIDDEN", message: "You can't change your own team membership." } }, { status: 403 });
    }
    if (!creatorPermissionsWithin(permissions!, normalizeCreatorPermissions(existing.role.permissions))) {
      return NextResponse.json({ error: { code: "FORBIDDEN", message: "You can't manage a member with more access than your own." } }, { status: 403 });
    }
  }

  if (parsed.data.roleId !== undefined) {
    const role = await prisma.creatorRole.findUnique({ where: { id: parsed.data.roleId } });
    if (!role || role.creatorId !== creatorId) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Role not found." } }, { status: 404 });
    }
    if (isTeamMember && !creatorPermissionsWithin(permissions!, normalizeCreatorPermissions(role.permissions))) {
      return NextResponse.json({ error: { code: "FORBIDDEN", message: "You can't assign a role with more access than your own." } }, { status: 403 });
    }
  }

  if (parsed.data.email !== undefined) {
    if (existing.userId && parsed.data.email.toLowerCase() !== existing.email.toLowerCase()) {
      return NextResponse.json({ error: { code: "LINKED_ACCOUNT", message: "Remove this member and invite the new address separately." } }, { status: 409 });
    }
    const emailTaken = await prisma.creatorTeamMember.findFirst({
      where: { creatorId: creatorId!, email: { equals: parsed.data.email, mode: "insensitive" }, id: { not: id } },
    });
    if (emailTaken) {
      return NextResponse.json({ error: { code: "EMAIL_TAKEN", message: "A team member with this email already exists." } }, { status: 409 });
    }
  }

  const updated = await prisma.creatorTeamMember.update({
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
  const { creatorId, permissions, isTeamMember, session, error } = await requireCreatorAccess("team", "manage");
  if (error) return error;

  const { id } = await params;
  const existing = await findOwned(id, creatorId!);
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Team member not found." } }, { status: 404 });
  }

  if (isTeamMember) {
    if (existing.userId === session!.user.id) {
      return NextResponse.json({ error: { code: "FORBIDDEN", message: "You can't remove your own team membership." } }, { status: 403 });
    }
    if (!creatorPermissionsWithin(permissions!, normalizeCreatorPermissions(existing.role.permissions))) {
      return NextResponse.json({ error: { code: "FORBIDDEN", message: "You can't remove a member with more access than your own." } }, { status: 403 });
    }
  }

  await prisma.creatorTeamMember.delete({ where: { id } });
  return NextResponse.json({ data: { id } });
}
