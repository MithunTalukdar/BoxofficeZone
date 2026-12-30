import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { normalizeSelectionStatusLabel } from "@/lib/submission-status";

function formatDate(d: Date | null) {
  if (!d) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export async function GET() {
  const { creatorId, error } = await requireCreatorAccess("submissions", "view");
  if (error) return error;

  const submissions = await prisma.submission.findMany({
    where: { creatorId: creatorId!, submissionStatus: { not: "Withdrawn" } },
    include: { project: true, festival: true },
    orderBy: { submittedAt: "desc" },
  });

  const data = submissions.map((s) => ({
    id: s.id,
    project: s.project.title,
    festival: s.festival.name,
    result: s.selectionStatus === "Under Review" ? "Pending" : normalizeSelectionStatusLabel(s.selectionStatus),
    certificate: s.hasCertificate && s.laurelImageUrl ? "Available" : "N/A",
    certificateUrl: s.hasCertificate ? s.laurelImageUrl : null,
    date: formatDate(s.festival.notificationDate ?? s.festival.eventStartDate),
    posterUrl: s.project.coverImage ?? undefined,
  }));

  return NextResponse.json({ data });
}
