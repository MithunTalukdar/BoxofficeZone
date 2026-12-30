// Backs the Analytics & Reports "Submissions & Tickets" tab's ticket-sales
// half. TicketOrder has no country column (documented gap — see the plan),
// so this report only breaks down by date range, year, and event; no
// country cut is offered here (the tab UI should make that explicit rather
// than silently omitting it).

import { prisma } from "@/lib/auth";
import { Prisma } from "@/generated/prisma/client";
import type { AnalyticsQuery, Granularity } from "./shared";

function ticketWhere(q: AnalyticsQuery): Prisma.TicketOrderWhereInput {
  return {
    createdAt: { gte: q.from, lte: q.to },
    ...(q.festivalId ? { festivalId: q.festivalId } : {}),
  };
}

function bucketLabel(d: Date, granularity: Granularity): string {
  const iso = d.toISOString();
  if (granularity === "day" || granularity === "week") return iso.slice(0, 10);
  if (granularity === "month") return iso.slice(0, 7);
  return iso.slice(0, 4);
}

// ticket_order.total/quantity are always the ORIGINAL purchase — never
// shrunk by a refund (see the schema comment on TicketOrder.refundedQuantity)
// — so "active" (still-earned) revenue needs each row's own unitPrice *
// refundedQuantity subtracted out, which a plain _sum aggregate/groupBy can't
// express. `"total" - "unitPrice" * "refundedQuantity"` is used throughout
// this file instead of a bare SUM("total").
const ACTIVE_REVENUE_SQL = Prisma.sql`"total" - "unitPrice" * "refundedQuantity"`;

async function trend(q: AnalyticsQuery) {
  const filters: Prisma.Sql[] = [Prisma.sql`"createdAt" >= ${q.from}`, Prisma.sql`"createdAt" <= ${q.to}`, Prisma.sql`"status" != 'Refunded'`];
  if (q.festivalId) filters.push(Prisma.sql`"festivalId" = ${q.festivalId}`);

  const rows = await prisma.$queryRaw<{ bucket: Date; count: bigint; revenue: unknown }[]>(
    Prisma.sql`
      SELECT date_trunc(${q.granularity}, "createdAt") AS bucket, COUNT(*) AS count, SUM(${ACTIVE_REVENUE_SQL}) AS revenue
      FROM "ticket_order"
      WHERE ${Prisma.join(filters, " AND ")}
      GROUP BY bucket
      ORDER BY bucket ASC
    `
  );
  return rows.map(r => ({ bucket: bucketLabel(r.bucket, q.granularity), count: Number(r.count), revenue: Number(r.revenue ?? 0) }));
}

export async function getTicketAnalytics(q: AnalyticsQuery) {
  const where = ticketWhere(q);
  const activeFilters: Prisma.Sql[] = [Prisma.sql`"createdAt" >= ${q.from}`, Prisma.sql`"createdAt" <= ${q.to}`, Prisma.sql`"status" != 'Refunded'`];
  if (q.festivalId) activeFilters.push(Prisma.sql`"festivalId" = ${q.festivalId}`);

  const [totalsRaw, refunded, byFestivalRaw, byYearRaw, trendRows] = await Promise.all([
    prisma.$queryRaw<{ count: bigint; revenue: unknown }[]>(
      Prisma.sql`SELECT COUNT(*) AS count, COALESCE(SUM(${ACTIVE_REVENUE_SQL}), 0) AS revenue FROM "ticket_order" WHERE ${Prisma.join(activeFilters, " AND ")}`
    ),
    // Both "Refunded" and "Partially Refunded" orders have had money
    // actually returned — refundAmount is 0/absent on any row that hasn't,
    // so this isn't limited to fully-refunded orders.
    prisma.ticketOrder.aggregate({ where: { ...where, status: { in: ["Refunded", "Partially Refunded"] } }, _count: true, _sum: { refundAmount: true } }),
    prisma.$queryRaw<{ festivalId: string; count: bigint; revenue: unknown }[]>(
      Prisma.sql`
        SELECT "festivalId", COUNT(*) AS count, SUM(${ACTIVE_REVENUE_SQL}) AS revenue
        FROM "ticket_order"
        WHERE ${Prisma.join([Prisma.sql`"createdAt" >= ${q.from}`, Prisma.sql`"createdAt" <= ${q.to}`, ...(q.festivalId ? [Prisma.sql`"festivalId" = ${q.festivalId}`] : [])], " AND ")}
        GROUP BY "festivalId"
        ORDER BY count DESC
        LIMIT 10
      `
    ),
    prisma.$queryRaw<{ year: number; count: bigint }[]>(
      Prisma.sql`SELECT EXTRACT(YEAR FROM "createdAt")::int AS year, COUNT(*) AS count FROM "ticket_order" WHERE "status" != 'Refunded' GROUP BY year ORDER BY year DESC`
    ),
    trend(q),
  ]);
  const totals = totalsRaw[0];

  const festivalIds = byFestivalRaw.map(r => r.festivalId);
  const festivals = festivalIds.length
    ? await prisma.festival.findMany({ where: { id: { in: festivalIds } }, select: { id: true, name: true } })
    : [];
  const festivalNameById = new Map(festivals.map(f => [f.id, f.name]));

  return {
    totals: { count: Number(totals?.count ?? 0), revenue: Number(totals?.revenue ?? 0) },
    refunded: { count: refunded._count, amount: Number(refunded._sum.refundAmount ?? 0) },
    trend: trendRows,
    byEvent: byFestivalRaw.map(r => ({
      festivalId: r.festivalId,
      festivalName: festivalNameById.get(r.festivalId) ?? "Unknown",
      count: Number(r.count),
      revenue: Number(r.revenue ?? 0),
    })),
    byYear: byYearRaw.map(r => ({ year: r.year, count: Number(r.count) })),
  };
}

export type TicketAnalytics = Awaited<ReturnType<typeof getTicketAnalytics>>;
