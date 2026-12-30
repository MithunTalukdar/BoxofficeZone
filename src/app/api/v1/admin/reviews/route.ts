import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { getAllReviewCriteria } from "@/lib/server/review-criteria";

// Platform-wide review/rating moderation — every review across every
// festival, who wrote it, what they rated, and whether the organizer and/or
// admin have hidden it from public view. Read-only listing; hide/unhide and
// delete live on the [id] route.
const MAX_ROWS = 500;

export async function GET(request: Request) {
  const { error } = await requireChannelPermission("reviews-moderation", "view");
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const festivalId = searchParams.get("festivalId")?.trim() ?? "";
  const creatorId = searchParams.get("creatorId")?.trim() ?? "";
  const visibility = searchParams.get("visibility")?.trim() ?? ""; // "visible" | "hidden" | ""
  const rating = searchParams.get("rating")?.trim() ?? ""; // "low" (<=2) | "high" (>=4) | ""
  const period = searchParams.get("period")?.trim() ?? ""; // "today" | "week" | "month" | "year" | "custom" | ""
  const fromParam = searchParams.get("from")?.trim() ?? "";
  const toParam = searchParams.get("to")?.trim() ?? "";

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let periodStart: Date | null = null;
  let periodEnd: Date | null = null;
  if (period === "today") {
    periodStart = startOfToday;
  } else if (period === "week") {
    periodStart = new Date(startOfToday.getTime() - 7 * 24 * 60 * 60 * 1000);
  } else if (period === "month") {
    periodStart = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
  } else if (period === "year") {
    periodStart = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
  } else if (period === "custom") {
    const from = fromParam ? new Date(fromParam) : null;
    const to = toParam ? new Date(toParam) : null;
    periodStart = from && !isNaN(from.getTime()) ? from : null;
    periodEnd = to && !isNaN(to.getTime()) ? new Date(to.getTime() + 24 * 60 * 60 * 1000) : null; // inclusive of the whole "to" day
  }

  const where = {
    ...(festivalId ? { festivalId } : {}),
    ...(creatorId ? { creatorId } : {}),
    ...(visibility === "visible" ? { hiddenByOrganizer: false, hiddenByAdmin: false } : {}),
    ...(rating === "low" ? { overall: { lte: 2 } } : {}),
    ...(rating === "high" ? { overall: { gte: 4 } } : {}),
    ...(periodStart || periodEnd
      ? { createdAt: { ...(periodStart ? { gte: periodStart } : {}), ...(periodEnd ? { lt: periodEnd } : {}) } }
      : {}),
    AND: [
      ...(visibility === "hidden" ? [{ OR: [{ hiddenByOrganizer: true }, { hiddenByAdmin: true }] }] : []),
      ...(q
        ? [
            {
              OR: [
                { text: { contains: q, mode: "insensitive" as const } },
                { creator: { name: { contains: q, mode: "insensitive" as const } } },
                { creator: { email: { contains: q, mode: "insensitive" as const } } },
                { festival: { name: { contains: q, mode: "insensitive" as const } } },
              ],
            },
          ]
        : []),
    ],
  };

  const [reviews, totalCount, hiddenCount, needsReplyCount] = await Promise.all([
    prisma.review.findMany({
      where,
      include: {
        creator: { select: { id: true, name: true, email: true, creatorProfile: { select: { username: true } } } },
        festival: { select: { id: true, name: true, slug: true, organizer: { select: { name: true } } } },
        submission: { include: { project: { select: { title: true } } } },
      },
      orderBy: { createdAt: "desc" },
      take: MAX_ROWS,
    }),
    prisma.review.count({ where }),
    // Real counts over every matching review, not just the page of rows
    // actually rendered — a search/filter can match far more than the
    // 500-row display cap.
    prisma.review.count({
      where: { ...where, AND: [...where.AND, { OR: [{ hiddenByOrganizer: true }, { hiddenByAdmin: true }] }] },
    }),
    // A cross-festival "Average Rating" would just average incomparable
    // scales together (a 5-star horror fest and a 3-star student showcase
    // mean nothing side by side) — this counts reviews still waiting on an
    // organizer reply instead, which is actually actionable platform-wide.
    prisma.review.count({ where: { ...where, response: null } }),
  ]);

  const [festivalOptions, creatorOptions, criteria] = await Promise.all([
    prisma.festival.findMany({ where: { reviews: { some: {} } }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { reviews: { some: {} } }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    getAllReviewCriteria(),
  ]);

  const data = reviews.map((r) => ({
    id: r.id,
    creator: { id: r.creator.id, name: r.creator.name, email: r.creator.email, username: r.creator.creatorProfile?.username ?? null },
    festival: { id: r.festival.id, name: r.festival.name, slug: r.festival.slug, organizerName: r.festival.organizer.name },
    projectTitle: r.submission?.project?.title ?? null,
    overall: r.overall,
    categoryRatings: r.categoryRatings as Record<string, number>,
    text: r.text,
    visibility: r.visibility,
    response: r.response,
    responseDate: r.responseDate,
    hiddenByOrganizer: r.hiddenByOrganizer,
    hiddenByAdmin: r.hiddenByAdmin,
    createdAt: r.createdAt,
  }));

  return NextResponse.json({
    data: {
      reviews: data,
      truncated: totalCount > MAX_ROWS,
      totalCount,
      needsReplyCount,
      hiddenCount,
      festivalOptions,
      creatorOptions,
      criteria,
    },
  });
}
