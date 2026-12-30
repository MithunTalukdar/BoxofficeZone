import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";

function formatDate(d: Date) {
  return d.toISOString().split("T")[0];
}

function initials(name: string) {
  return name.slice(0, 2).toUpperCase();
}

export async function GET() {
  const { creatorId, error } = await requireCreatorAccess("reviews", "view");
  if (error) return error;

  const [reviews, pendingSubmissions] = await Promise.all([
    prisma.review.findMany({
      where: { creatorId: creatorId! },
      include: { festival: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.submission.findMany({
      where: {
        creatorId: creatorId!,
        submissionStatus: { not: "Withdrawn" },
        selectionStatus: { not: "Under Review" },
        review: null,
      },
      include: { festival: true, project: true },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  return NextResponse.json({
    data: {
      reviews: reviews.map((r) => ({
        id: r.id,
        festivalName: r.festival.name,
        festivalInitials: initials(r.festival.name),
        date: formatDate(r.createdAt),
        text: r.text,
        overall: r.overall,
        categoryRatings: r.categoryRatings as Record<string, number>,
        visibility: r.visibility,
        response: r.response ?? undefined,
        responseDate: r.responseDate ? formatDate(r.responseDate) : undefined,
      })),
      pending: pendingSubmissions.map((s) => ({
        id: s.id,
        festivalName: s.festival.name,
        festivalInitials: initials(s.festival.name),
        project: s.project.title,
        result: s.selectionStatus,
        date: formatDate(s.updatedAt),
      })),
    },
  });
}
