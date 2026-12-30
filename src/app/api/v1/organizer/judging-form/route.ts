import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";
import { JUDGING_FORM_PROJECT_TYPES, JUDGING_FORM_DEFAULT_PROJECT_TYPE, GENERIC_DEFAULT_CRITERIA } from "@/lib/judging-form-defaults";

export async function GET(request: NextRequest) {
  const { organizerId, error } = await requireOrganizerAccess("judges", "view");
  if (error) return error;

  const festival = await getOrganizerFestival(organizerId!);
  if (!festival) return NextResponse.json({ data: null });

  const projectType = request.nextUrl.searchParams.get("projectType") ?? JUDGING_FORM_DEFAULT_PROJECT_TYPE;

  const form = await prisma.judgingForm.findUnique({
    where: { festivalId_projectType: { festivalId: festival.id, projectType } },
  });
  if (!form) {
    return NextResponse.json({
      data: {
        projectType,
        isDefaultVariant: false,
        mode: "default",
        criteria: JUDGING_FORM_PROJECT_TYPES[projectType] ?? GENERIC_DEFAULT_CRITERIA,
        showComments: true,
        showRecommendation: true,
        customQuestions: [],
      },
    });
  }

  return NextResponse.json({
    data: {
      projectType: form.projectType,
      isDefaultVariant: form.isDefaultVariant,
      mode: form.mode,
      criteria: form.criteria,
      showComments: form.showComments,
      showRecommendation: form.showRecommendation,
      customQuestions: form.customQuestions,
    },
  });
}

const customQuestionSchema = z.object({
  id: z.string(),
  question: z.string().min(1),
  type: z.enum(["text", "paragraph", "checkbox", "dropdown", "yesno"]),
  options: z.array(z.string()).optional(),
  required: z.boolean().optional(),
});

const bodySchema = z.object({
  projectType: z.string().min(1),
  isDefaultVariant: z.boolean().optional(),
  mode: z.enum(["default", "custom"]),
  criteria: z.array(z.string().min(1)).min(1),
  showComments: z.boolean(),
  showRecommendation: z.boolean(),
  customQuestions: z.array(customQuestionSchema),
});

export async function PUT(request: Request) {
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
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Create a festival before setting up judging forms." } }, { status: 404 });
  }

  const { projectType, isDefaultVariant, mode, criteria, showComments, showRecommendation, customQuestions } = parsed.data;

  // Only one variant per festival can be the fallback default.
  if (isDefaultVariant) {
    await prisma.judgingForm.updateMany({
      where: { festivalId: festival.id, projectType: { not: projectType } },
      data: { isDefaultVariant: false },
    });
  }

  const form = await prisma.judgingForm.upsert({
    where: { festivalId_projectType: { festivalId: festival.id, projectType } },
    create: { festivalId: festival.id, projectType, isDefaultVariant: !!isDefaultVariant, mode, criteria, showComments, showRecommendation, customQuestions },
    update: { isDefaultVariant: isDefaultVariant ?? undefined, mode, criteria, showComments, showRecommendation, customQuestions },
  });

  return NextResponse.json({
    data: {
      projectType: form.projectType,
      isDefaultVariant: form.isDefaultVariant,
      mode: form.mode,
      criteria: form.criteria,
      showComments: form.showComments,
      showRecommendation: form.showRecommendation,
      customQuestions: form.customQuestions,
    },
  });
}
