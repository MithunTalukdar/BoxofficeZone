import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { PROJECT_FULL_INCLUDE, mapProjectForDisplay } from "@/lib/project-mapper";
import { computeProjectLock } from "@/lib/server/project-lock";

export async function GET() {
  const { creatorId, error } = await requireCreatorAccess("projects", "view");
  if (error) return error;

  const projects = await prisma.project.findMany({
    where: { creatorId: creatorId! },
    orderBy: { createdAt: "desc" },
    include: PROJECT_FULL_INCLUDE,
  });

  const submissions = await prisma.submission.findMany({
    where: { projectId: { in: projects.map((p) => p.id) } },
    select: { projectId: true, submissionStatus: true, selectionStatus: true, festival: { select: { name: true, eventEndDate: true } } },
  });

  const statsByProject = new Map<string, { submissions: number; selections: number; finalists: number; honorableMentions: number; withdrawn: number; notSelected: number }>();
  const submissionsByProject = new Map<string, typeof submissions>();
  for (const s of submissions) {
    const stats = statsByProject.get(s.projectId) ?? { submissions: 0, selections: 0, finalists: 0, honorableMentions: 0, withdrawn: 0, notSelected: 0 };
    stats.submissions += 1;
    if (s.selectionStatus === "Selected") stats.selections += 1;
    if (s.selectionStatus === "Finalist") stats.finalists += 1;
    if (s.selectionStatus === "Honourable Mention") stats.honorableMentions += 1;
    if (s.selectionStatus === "Not Selected") stats.notSelected += 1;
    if (s.submissionStatus === "Withdrawn") stats.withdrawn += 1;
    statsByProject.set(s.projectId, stats);
    submissionsByProject.set(s.projectId, [...(submissionsByProject.get(s.projectId) ?? []), s]);
  }

  const data = projects.map((p) =>
    mapProjectForDisplay(
      p,
      statsByProject.get(p.id) ?? { submissions: 0, selections: 0, finalists: 0, honorableMentions: 0, withdrawn: 0, notSelected: 0 },
      computeProjectLock(submissionsByProject.get(p.id) ?? []),
    ),
  );

  return NextResponse.json({ data });
}
