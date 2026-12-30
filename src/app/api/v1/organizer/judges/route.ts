import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";
import { sendJudgeInvitation } from "@/lib/server/invitation-emails";
import { provisionJudgeLogin } from "@/lib/server/judge-login";
import { matchJudgePermissionPreset, normalizeJudgePermissions } from "@/lib/judge-permissions";

export async function GET() {
  const { organizerId, error } = await requireOrganizerAccess("judges", "view");
  if (error) return error;

  const festival = await getOrganizerFestival(organizerId!);
  if (!festival) return NextResponse.json({ data: [] });

  const judges = await prisma.judge.findMany({
    where: { festivalId: festival.id },
    include: {
      _count: { select: { submissions: true } },
      submissions: { select: { submissionStatus: true, selectionStatus: true } },
    },
    orderBy: { invitedAt: "asc" },
  });

  const data = judges.map((j) => {
    const assigned = j.submissions.length;
    const completed = j.submissions.filter((s) => s.selectionStatus !== "Under Review").length;
    return {
      id: j.id,
      name: j.name,
      email: j.email,
      specialization: j.specialization,
      isActive: j.isActive,
      invitedAt: j.invitedAt,
      acceptedAt: j.acceptedAt,
      status: j.acceptedAt ? "Active" : "Pending",
      hasLogin: !!j.userId,
      assigned,
      completed,
      pending: assigned - completed,
      permissionPreset: j.permissionPreset,
      canChangeSelectionStatus: j.canChangeSelectionStatus,
      canChangeSubmissionStatus: j.canChangeSubmissionStatus,
      canAddNotes: j.canAddNotes,
      canDownloadProject: j.canDownloadProject,
      canViewProject: j.canViewProject,
    };
  });

  return NextResponse.json({ data });
}

const permissionsSchema = z.object({
  canChangeSelectionStatus: z.boolean(),
  canChangeSubmissionStatus: z.boolean(),
  canAddNotes: z.boolean(),
  canDownloadProject: z.boolean(),
  canViewProject: z.boolean(),
});

const bodySchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  specialization: z.string().optional().default("General"),
  permissions: permissionsSchema.optional(),
  permissionPreset: z.string().optional(),
});

export async function POST(request: Request) {
  const { organizerId, error } = await requireOrganizerAccess("judges", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const festival = await getOrganizerFestival(organizerId!);
  if (!festival) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Create a festival before adding judges." } },
      { status: 404 },
    );
  }

  const permissions = normalizeJudgePermissions(parsed.data.permissions);
  const permissionPreset = parsed.data.permissionPreset ?? matchJudgePermissionPreset(permissions);

  const judge = await prisma.judge.create({
    data: {
      festivalId: festival.id,
      name: parsed.data.name,
      email: parsed.data.email,
      specialization: parsed.data.specialization,
      isActive: true,
      permissionPreset,
      ...permissions,
    },
  });

  await sendJudgeInvitation({ judge, festival }).catch((err) =>
    console.error("Failed to send judge invitation email", err),
  );

  await provisionJudgeLogin(judge, festival).catch((err) =>
    console.error("Failed to auto-provision judge login", err),
  );

  return NextResponse.json({ data: judge }, { status: 201 });
}
