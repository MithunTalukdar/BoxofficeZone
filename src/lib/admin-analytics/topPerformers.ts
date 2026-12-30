// Backs the Analytics & Reports "Top Performers" tab — top project
// category, top genre, top festival category, and top festival, each
// filterable by the shared date range / country / festival query params.
//
// Project.categories and Project.genres are Postgres array columns
// (String[]), which Prisma's query builder can't group by directly, so
// those two reports use raw SQL with unnest(). "Festival category" is the
// per-festival submission category (FestivalCategory.name, e.g. "Short
// Film") rather than the project's own free-form category tags — matches
// the distinction already drawn in the schema between FestivalCategory
// (what a festival accepts) and Project.categories (how a creator tags
// their own project).

import { prisma } from "@/lib/auth";
import { Prisma } from "@/generated/prisma/client";
import type { AnalyticsQuery } from "./shared";

function submissionFilters(q: AnalyticsQuery): Prisma.Sql[] {
  const filters: Prisma.Sql[] = [Prisma.sql`s."submittedAt" >= ${q.from}`, Prisma.sql`s."submittedAt" <= ${q.to}`];
  if (q.country) filters.push(Prisma.sql`lower(s."country") = lower(${q.country})`);
  if (q.festivalId) filters.push(Prisma.sql`s."festivalId" = ${q.festivalId}`);
  return filters;
}

export async function getTopPerformersAnalytics(q: AnalyticsQuery) {
  const filters = submissionFilters(q);

  const [topProjectCategories, topGenres, byCategoryId, byFestival] = await Promise.all([
    prisma.$queryRaw<{ category: string; count: bigint }[]>(
      Prisma.sql`
        SELECT category, COUNT(*) AS count
        FROM (
          SELECT unnest(p."categories") AS category
          FROM "submission" s JOIN "project" p ON p.id = s."projectId"
          WHERE ${Prisma.join(filters, " AND ")}
        ) t
        GROUP BY category
        ORDER BY count DESC
        LIMIT 10
      `
    ),
    prisma.$queryRaw<{ genre: string; count: bigint }[]>(
      Prisma.sql`
        SELECT genre, COUNT(*) AS count
        FROM (
          SELECT unnest(p."genres") AS genre
          FROM "submission" s JOIN "project" p ON p.id = s."projectId"
          WHERE ${Prisma.join(filters, " AND ")}
        ) t
        GROUP BY genre
        ORDER BY count DESC
        LIMIT 10
      `
    ),
    prisma.submission.groupBy({
      by: ["categoryId"],
      where: {
        submittedAt: { gte: q.from, lte: q.to },
        ...(q.country ? { country: { equals: q.country, mode: "insensitive" as const } } : {}),
        ...(q.festivalId ? { festivalId: q.festivalId } : {}),
      },
      _count: true,
    }),
    prisma.submission.groupBy({
      by: ["festivalId"],
      where: {
        submittedAt: { gte: q.from, lte: q.to },
        ...(q.country ? { country: { equals: q.country, mode: "insensitive" as const } } : {}),
        ...(q.festivalId ? { festivalId: q.festivalId } : {}),
      },
      _count: true,
      _sum: { totalPaid: true },
    }),
  ]);

  const categoryIds = byCategoryId.map(r => r.categoryId);
  const categories = categoryIds.length
    ? await prisma.festivalCategory.findMany({ where: { id: { in: categoryIds } }, select: { id: true, name: true } })
    : [];
  const categoryNameById = new Map(categories.map(c => [c.id, c.name]));
  const categoryCountByName = new Map<string, number>();
  for (const row of byCategoryId) {
    const name = categoryNameById.get(row.categoryId) ?? "Unknown";
    categoryCountByName.set(name, (categoryCountByName.get(name) ?? 0) + row._count);
  }
  const topFestivalCategories = Array.from(categoryCountByName.entries())
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([name, count]) => ({ name, count }));

  const festivalIds = byFestival.map(r => r.festivalId);
  const festivals = festivalIds.length
    ? await prisma.festival.findMany({ where: { id: { in: festivalIds } }, select: { id: true, name: true } })
    : [];
  const festivalNameById = new Map(festivals.map(f => [f.id, f.name]));
  const topFestivals = byFestival
    .map(r => ({
      festivalId: r.festivalId,
      festivalName: festivalNameById.get(r.festivalId) ?? "Unknown",
      submissions: r._count,
      revenue: Number(r._sum.totalPaid ?? 0),
    }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10);

  return {
    topProjectCategories: topProjectCategories.map(r => ({ name: r.category, count: Number(r.count) })),
    topGenres: topGenres.map(r => ({ name: r.genre, count: Number(r.count) })),
    topFestivalCategories,
    topFestivals,
  };
}

export type TopPerformersAnalytics = Awaited<ReturnType<typeof getTopPerformersAnalytics>>;
