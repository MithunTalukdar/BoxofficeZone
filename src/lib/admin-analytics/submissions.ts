// Backs the Analytics & Reports "Submissions & Tickets" tab — submission
// history filterable by date range, country, and event (festival), with a
// bucketed trend line, a country breakdown, and a per-festival breakdown.
// Country/event groupBys use Prisma's typed query builder (fully
// parameterized); only the granularity-bucketed trend needs raw SQL for
// Postgres date_trunc(), built with Prisma.sql/Prisma.join so every filter
// value is still bound as a parameter, never string-interpolated.

import { prisma } from "@/lib/auth";
import { Prisma } from "@/generated/prisma/client";
import type { AnalyticsQuery, Granularity } from "./shared";

function submissionWhere(q: AnalyticsQuery): Prisma.SubmissionWhereInput {
  return {
    submittedAt: { gte: q.from, lte: q.to },
    ...(q.country ? { country: { equals: q.country, mode: "insensitive" as const } } : {}),
    ...(q.festivalId ? { festivalId: q.festivalId } : {}),
  };
}

async function trend(q: AnalyticsQuery) {
  const filters: Prisma.Sql[] = [Prisma.sql`"submittedAt" >= ${q.from}`, Prisma.sql`"submittedAt" <= ${q.to}`];
  if (q.country) filters.push(Prisma.sql`lower("country") = lower(${q.country})`);
  if (q.festivalId) filters.push(Prisma.sql`"festivalId" = ${q.festivalId}`);

  const rows = await prisma.$queryRaw<{ bucket: Date; count: bigint; revenue: unknown }[]>(
    Prisma.sql`
      SELECT date_trunc(${q.granularity}, "submittedAt") AS bucket, COUNT(*) AS count, SUM("totalPaid") AS revenue
      FROM "submission"
      WHERE ${Prisma.join(filters, " AND ")}
      GROUP BY bucket
      ORDER BY bucket ASC
    `
  );
  return rows.map(r => ({
    bucket: bucketLabel(r.bucket, q.granularity),
    count: Number(r.count),
    revenue: Number(r.revenue ?? 0),
  }));
}

function bucketLabel(d: Date, granularity: Granularity): string {
  const iso = d.toISOString();
  if (granularity === "day" || granularity === "week") return iso.slice(0, 10);
  if (granularity === "month") return iso.slice(0, 7);
  return iso.slice(0, 4);
}

export async function getSubmissionAnalytics(q: AnalyticsQuery) {
  const where = submissionWhere(q);

  const [totals, byCountryRaw, byFestivalRaw, byYearRaw, trendRows] = await Promise.all([
    prisma.submission.aggregate({ where, _count: true, _sum: { totalPaid: true } }),
    prisma.submission.groupBy({ by: ["country"], where, _count: true, orderBy: { _count: { country: "desc" } }, take: 10 }),
    prisma.submission.groupBy({ by: ["festivalId"], where, _count: true, _sum: { totalPaid: true }, orderBy: { _count: { festivalId: "desc" } }, take: 10 }),
    prisma.$queryRaw<{ year: number; count: bigint }[]>(
      Prisma.sql`SELECT EXTRACT(YEAR FROM "submittedAt")::int AS year, COUNT(*) AS count FROM "submission" GROUP BY year ORDER BY year DESC`
    ),
    trend(q),
  ]);

  const festivalIds = byFestivalRaw.map(r => r.festivalId);
  const festivals = festivalIds.length
    ? await prisma.festival.findMany({ where: { id: { in: festivalIds } }, select: { id: true, name: true } })
    : [];
  const festivalNameById = new Map(festivals.map(f => [f.id, f.name]));

  return {
    totals: { count: totals._count, revenue: Number(totals._sum.totalPaid ?? 0) },
    trend: trendRows,
    byCountry: byCountryRaw.filter(r => r.country).map(r => ({ country: r.country as string, count: r._count })),
    byEvent: byFestivalRaw.map(r => ({
      festivalId: r.festivalId,
      festivalName: festivalNameById.get(r.festivalId) ?? "Unknown",
      count: r._count,
      revenue: Number(r._sum.totalPaid ?? 0),
    })),
    byYear: byYearRaw.map(r => ({ year: r.year, count: Number(r.count) })),
  };
}

export type SubmissionAnalytics = Awaited<ReturnType<typeof getSubmissionAnalytics>>;
