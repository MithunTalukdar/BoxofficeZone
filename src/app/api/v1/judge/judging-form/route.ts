import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireJudge } from "@/lib/judge-auth";
import { JUDGING_FORM_PROJECT_TYPES, JUDGING_FORM_DEFAULT_PROJECT_TYPE, GENERIC_DEFAULT_CRITERIA } from "@/lib/judging-form-defaults";

export async function GET(request: NextRequest) {
  const { judge, error } = await requireJudge();
  if (error) return error;

  const submissionId = request.nextUrl.searchParams.get("submissionId");

  let projectType: string | null = null;
  if (submissionId) {
    const submission = await prisma.submission.findUnique({
      where: { id: submissionId },
      select: { judgeId: true, project: { select: { projectType: true } } },
    });
    if (!submission || submission.judgeId !== judge!.id) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Submission not found." } }, { status: 404 });
    }
    projectType = submission.project.projectType;
  }

  // Resolve, in order: the variant matching this submission's real project
  // type -> the festival's designated fallback variant -> the hardcoded
  // built-in default if the festival hasn't configured any forms at all.
  const form =
    (projectType &&
      (await prisma.judgingForm.findUnique({
        where: { festivalId_projectType: { festivalId: judge!.festivalId, projectType } },
      }))) ||
    (await prisma.judgingForm.findFirst({ where: { festivalId: judge!.festivalId, isDefaultVariant: true } }));

  if (!form) {
    return NextResponse.json({
      data: {
        criteria: (projectType && JUDGING_FORM_PROJECT_TYPES[projectType]) || JUDGING_FORM_PROJECT_TYPES[JUDGING_FORM_DEFAULT_PROJECT_TYPE] || GENERIC_DEFAULT_CRITERIA,
        showComments: true,
        showRecommendation: true,
        customQuestions: [],
      },
    });
  }

  return NextResponse.json({
    data: {
      criteria: form.criteria,
      showComments: form.showComments,
      showRecommendation: form.showRecommendation,
      customQuestions: form.customQuestions,
    },
  });
}
