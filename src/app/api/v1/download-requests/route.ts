import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";

function formatDate(d: Date) {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export async function GET() {
  const { creatorId, error } = await requireCreatorAccess("submissions", "view");
  if (error) return error;

  const requests = await prisma.downloadRequest.findMany({
    where: { creatorId: creatorId! },
    include: { submission: { include: { project: true, festival: true } } },
    orderBy: { requestedAt: "desc" },
  });

  const data = requests.map((r) => ({
    id: r.id,
    festival: r.submission.festival.name,
    festivalLogo: r.submission.festival.logo ?? "",
    project: r.submission.project.title,
    projectPoster: r.submission.project.coverImage ?? "",
    projectInfo: [r.submission.project.category, r.submission.project.completionYear].filter(Boolean).join(" · "),
    date: formatDate(r.requestedAt),
    status: r.status,
  }));

  return NextResponse.json({ data });
}
