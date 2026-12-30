import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { CREATOR_PERMISSION_AREAS, PERMISSION_LEVELS, normalizeCreatorPermissions } from "@/lib/creator-roles";

const permissionsSchema = z.object(
  Object.fromEntries(CREATOR_PERMISSION_AREAS.map(a => [a.id, z.enum(PERMISSION_LEVELS.map(l => l.id) as [string, ...string[]])])),
);

export async function GET() {
  const { creatorId, error } = await requireCreatorAccess("team", "view");
  if (error) return error;

  const roles = await prisma.creatorRole.findMany({
    where: { creatorId: creatorId! },
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { teamMembers: true } } },
  });

  return NextResponse.json({ data: roles });
}

const bodySchema = z.object({
  name: z.string().trim().min(1),
  isDefault: z.boolean().default(false),
  permissions: permissionsSchema,
});

export async function POST(request: Request) {
  // Roles decide what everyone else can do, so only the workspace owner edits
  // them — a team member with Team & Roles: Manage can't widen their own access.
  const { creatorId, isTeamMember, error } = await requireCreatorAccess("team", "manage");
  if (error) return error;
  if (isTeamMember) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Only the account owner can create roles." } }, { status: 403 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const existing = await prisma.creatorRole.findFirst({
    where: { creatorId: creatorId!, name: { equals: parsed.data.name, mode: "insensitive" } },
  });
  if (existing) {
    return NextResponse.json({ error: { code: "NAME_TAKEN", message: "A role with this name already exists." } }, { status: 409 });
  }

  const role = await prisma.creatorRole.create({
    data: {
      creatorId: creatorId!,
      name: parsed.data.name,
      isDefault: parsed.data.isDefault,
      permissions: normalizeCreatorPermissions(parsed.data.permissions),
    },
  });

  return NextResponse.json({ data: role }, { status: 201 });
}
