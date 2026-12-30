// Backs the Analytics & Reports "Revenue & Expenses" tab's commission
// report — Total Platform Commission Earned, both on a per-festival and a
// per-project basis, with a day/week/month/year trend. Always goes through
// commissionRateFor()/DEFAULT_COMMISSION_RATE from src/lib/admin-shared.ts,
// the same helper src/app/api/v1/admin/dashboard/route.ts uses, so the two
// surfaces never compute commission two different ways. Ticket sales are
// not commissioned (same rule as the dashboard route) — only submission
// fees are.

import { prisma } from "@/lib/auth";
import { Prisma } from "@/generated/prisma/client";
import { DEFAULT_COMMISSION_RATE, commissionRateFor } from "@/lib/admin-shared";
import type { AnalyticsQuery, Granularity } from "./shared";

function bucketLabel(d: Date, granularity: Granularity): string {
  const iso = d.toISOString();
  if (granularity === "day" || granularity === "week") return iso.slice(0, 10);
  if (granularity === "month") return iso.slice(0, 7);
  return iso.slice(0, 4);
}

export async function getCommissionAnalytics(q: AnalyticsQuery) {
  const festivalFilter = q.festivalId ? Prisma.sql`AND "festivalId" = ${q.festivalId}` : Prisma.empty;

  const [bucketedRows, byFestival, byProject] = await Promise.all([
    prisma.$queryRaw<{ bucket: Date; festivalId: string; paid: unknown }[]>(
      Prisma.sql`
        SELECT date_trunc(${q.granularity}, "submittedAt") AS bucket, "festivalId", SUM("totalPaid") AS paid
        FROM "submission"
        WHERE "submittedAt" >= ${q.from} AND "submittedAt" <= ${q.to} ${festivalFilter}
        GROUP BY bucket, "festivalId"
      `
    ),
    prisma.submission.groupBy({
      by: ["festivalId"],
      where: { submittedAt: { gte: q.from, lte: q.to }, ...(q.festivalId ? { festivalId: q.festivalId } : {}) },
      _sum: { totalPaid: true },
    }),
    prisma.submission.groupBy({
      by: ["projectId", "festivalId"],
      where: { submittedAt: { gte: q.from, lte: q.to }, ...(q.festivalId ? { festivalId: q.festivalId } : {}) },
      _sum: { totalPaid: true },
    }),
  ]);

  const festivalIds = Array.from(new Set([...byFestival.map(r => r.festivalId), ...byProject.map(r => r.festivalId)]));
  const festivals = festivalIds.length
    ? await prisma.festival.findMany({ where: { id: { in: festivalIds } }, select: { id: true, name: true, commissionRate: true } })
    : [];
  const festivalById = new Map(festivals.map(f => [f.id, f]));
  const rateFor = (festivalId: string) => commissionRateFor(festivalById.get(festivalId)?.commissionRate);

  // Trend — commission per bucket, summed across every festival active in that bucket.
  const trendMap = new Map<string, number>();
  for (const row of bucketedRows) {
    const key = bucketLabel(new Date(row.bucket), q.granularity);
    const commission = (Number(row.paid ?? 0) * rateFor(row.festivalId)) / 100;
    trendMap.set(key, (trendMap.get(key) ?? 0) + commission);
  }
  const trend = Array.from(trendMap.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([bucket, commission]) => ({ bucket, commission }));

  // Per-festival leaderboard.
  const topFestivals = byFestival
    .map(r => ({
      festivalId: r.festivalId,
      festivalName: festivalById.get(r.festivalId)?.name ?? "Unknown",
      revenue: Number(r._sum.totalPaid ?? 0),
      commission: (Number(r._sum.totalPaid ?? 0) * rateFor(r.festivalId)) / 100,
    }))
    .sort((a, b) => b.commission - a.commission)
    .slice(0, 10);

  // Per-project leaderboard — a project can submit to several festivals at
  // different rates, so accumulate commission per projectId across rows
  // before ranking.
  const projectCommission = new Map<string, number>();
  for (const row of byProject) {
    const commission = (Number(row._sum.totalPaid ?? 0) * rateFor(row.festivalId)) / 100;
    projectCommission.set(row.projectId, (projectCommission.get(row.projectId) ?? 0) + commission);
  }
  const topProjectIds = Array.from(projectCommission.entries()).sort(([, a], [, b]) => b - a).slice(0, 10);
  const projects = topProjectIds.length
    ? await prisma.project.findMany({ where: { id: { in: topProjectIds.map(([id]) => id) } }, select: { id: true, title: true } })
    : [];
  const projectTitleById = new Map(projects.map(p => [p.id, p.title]));
  const topProjects = topProjectIds.map(([projectId, commission]) => ({
    projectId,
    projectTitle: projectTitleById.get(projectId) ?? "Unknown",
    commission,
  }));

  const totalCommission = byFestival.reduce((sum, r) => sum + (Number(r._sum.totalPaid ?? 0) * rateFor(r.festivalId)) / 100, 0);

  return { totalCommission, defaultCommissionRate: DEFAULT_COMMISSION_RATE, trend, topFestivals, topProjects };
}

export type CommissionAnalytics = Awaited<ReturnType<typeof getCommissionAnalytics>>;
