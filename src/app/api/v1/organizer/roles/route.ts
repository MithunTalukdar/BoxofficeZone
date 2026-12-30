import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizer, requireOrganizerAccess } from "@/lib/organizer-auth";
import { organizerPermissionsWithin, PERMISSION_AREAS, PERMISSION_LEVELS, normalizePermissions } from "@/lib/organizer-roles";

const permissionsSchema = z.object(
  Object.fromEntries(PERMISSION_AREAS.map(a => [a.id, z.enum(PERMISSION_LEVELS.map(l => l.id) as [string, ...string[]])])),
);

export async function GET() {
  const { organizerId, permissions, error } = await requireOrganizerAccess("team", "view");
  if (error) return error;

  const roles = await prisma.organizerRole.findMany({
    where: { organizerId: organizerId! },
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { teamMembers: true } } },
  });

  return NextResponse.json({ data: roles.filter((role) => organizerPermissionsWithin(permissions!, normalizePermissions(role.permissions))) });
}

const bodySchema = z.object({
  name: z.string().min(1),
  isDefault: z.boolean().default(false),
  permissions: permissionsSchema,
});

export async function POST(request: Request) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const existing = await prisma.organizerRole.findFirst({
    where: { organizerId: session!.user.id, name: { equals: parsed.data.name, mode: "insensitive" } },
  });
  if (existing) {
    return NextResponse.json({ error: { code: "NAME_TAKEN", message: "A role with this name already exists." } }, { status: 409 });
  }

  const role = await prisma.organizerRole.create({
    data: {
      organizerId: session!.user.id,
      name: parsed.data.name,
      isDefault: parsed.data.isDefault,
      permissions: normalizePermissions(parsed.data.permissions),
    },
  });

  return NextResponse.json({ data: role }, { status: 201 });
}
