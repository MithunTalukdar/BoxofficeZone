import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";
import { matchJudgePermissionPreset, normalizeJudgePermissions } from "@/lib/judge-permissions";

const permissionsSchema = z.object({
  canChangeSelectionStatus: z.boolean(),
  canChangeSubmissionStatus: z.boolean(),
  canAddNotes: z.boolean(),
  canDownloadProject: z.boolean(),
  canViewProject: z.boolean(),
});

const patchSchema = z.object({
  permissions: permissionsSchema.optional(),
  permissionPreset: z.string().optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("judges", "manage");
  if (error) return error;

  const { id } = await params;
  const parsed = patchSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const festival = await getOrganizerFestival(organizerId!);
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Judge not found." } }, { status: 404 });
  }

  const judge = await prisma.judge.findUnique({ where: { id } });
  if (!judge || judge.festivalId !== festival.id) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Judge not found." } }, { status: 404 });
  }

  const permissions = parsed.data.permissions ? normalizeJudgePermissions(parsed.data.permissions) : undefined;
  const permissionPreset = permissions ? (parsed.data.permissionPreset ?? matchJudgePermissionPreset(permissions)) : parsed.data.permissionPreset;

  const updated = await prisma.judge.update({
    where: { id },
    data: {
      ...(permissions ?? {}),
      ...(permissionPreset !== undefined ? { permissionPreset } : {}),
      ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
    },
  });

  return NextResponse.json({ data: updated });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("judges", "manage");
  if (error) return error;

  const { id } = await params;
  const festival = await getOrganizerFestival(organizerId!);
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Judge not found." } }, { status: 404 });
  }

  const judge = await prisma.judge.findUnique({ where: { id } });
  if (!judge || judge.festivalId !== festival.id) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Judge not found." } }, { status: 404 });
  }

  await prisma.submission.updateMany({ where: { judgeId: id }, data: { judgeId: null } });
  if (judge.userId) {
    await prisma.user.update({ where: { id: judge.userId }, data: { hasJudgeAccess: false } });
  }
  await prisma.judge.delete({ where: { id } });

  return NextResponse.json({ data: { id } });
}
