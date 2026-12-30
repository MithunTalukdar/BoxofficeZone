import { submissionMediaAccess } from "@/lib/server/project-file-access";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireJudge } from "@/lib/judge-auth";
import { ownedVideoSigner } from "@/lib/server/video-assets";

export async function GET() {
  const { judge, error } = await requireJudge();
  if (error) return error;

  const submissions = await prisma.submission.findMany({
    where: { judgeId: judge!.id, submissionStatus: { not: "Withdrawn" }, project: { suspended: false } },
    include: {
      project: { select: { filePrivacy: true, suspended: true, title: true, synopsis: true, coverImage: true, mainProjectUrl: true, runtime: true, projectType: true, creatorId: true } },
      category: { select: { name: true } },
    },
    orderBy: { submittedAt: "asc" },
  });

  const canView = judge!.canViewProject;

  const sign = await ownedVideoSigner(submissions.map((s) => s.project.mainProjectUrl));

  const data = submissions.map((s) => ({
    id: s.id,
    projectTitle: s.project.title,
    synopsis: canView ? s.project.synopsis : null,
    coverImage: canView ? s.project.coverImage : null,
    mainProjectUrl: canView && submissionMediaAccess(s.project, s.submissionStatus) === "granted" ? sign(s.project.mainProjectUrl, s.project.creatorId) : null,
    runtime: s.project.runtime,
    projectType: s.project.projectType,
    category: s.category.name,
    score: s.score,
    judgeFeedback: s.judgeFeedback,
    criteriaScores: s.criteriaScores,
    recommendation: s.recommendation,
    customAnswers: canView ? s.customAnswers : null,
    scoredAt: s.scoredAt,
    submissionStatus: s.submissionStatus,
    selectionStatus: s.selectionStatus,
    canViewProject: judge!.canViewProject,
    downloadAllowed: judge!.canDownloadProject,
    canChangeSelectionStatus: judge!.canChangeSelectionStatus,
    canChangeSubmissionStatus: judge!.canChangeSubmissionStatus,
    canAddNotes: judge!.canAddNotes,
  }));

  return NextResponse.json({ data }, { headers: { "Cache-Control": "private, no-store" } });
}
