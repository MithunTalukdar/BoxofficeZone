// Backs the Analytics & Reports "Revenue & Expenses" tab's revenue half —
// gross/net breakdown across every real paid-transaction source
// (submissions, tickets, donations, marketing bookings, membership
// subscriptions) plus a day/week/month/year revenue trend.
//
// "Design Services" has no price/amount field on DesignServiceRequest (it's
// an inquiry, not a transaction — see src/lib/admin-analytics/expenses.ts's
// header note for the fuller data-gap writeup) so its revenue line is
// sourced from OrganizerTransaction (type "Design Services"), which is
// self-reported bookkeeping, not an authoritative platform charge. It's
// surfaced as `approximate: true` so the UI can label it rather than mixing
// it silently into the same number as the real transaction sources.

import { prisma } from "@/lib/auth";
import { Prisma } from "@/generated/prisma/client";
import type { AnalyticsQuery, Granularity } from "./shared";

function bucketLabel(d: Date, granularity: Granularity): string {
  const iso = d.toISOString();
  if (granularity === "day" || granularity === "week") return iso.slice(0, 10);
  if (granularity === "month") return iso.slice(0, 7);
  return iso.slice(0, 4);
}

async function bucketedSum(table: string, dateColumn: string, amountColumn: string, q: AnalyticsQuery, extraFilters: Prisma.Sql[] = []) {
  const filters: Prisma.Sql[] = [
    Prisma.sql`"${Prisma.raw(dateColumn)}" >= ${q.from}`,
    Prisma.sql`"${Prisma.raw(dateColumn)}" <= ${q.to}`,
    ...(q.festivalId ? [Prisma.sql`"festivalId" = ${q.festivalId}`] : []),
    ...extraFilters,
  ];
  const rows = await prisma.$queryRaw<{ bucket: Date; value: unknown }[]>(
    Prisma.sql`
      SELECT date_trunc(${q.granularity}, "${Prisma.raw(dateColumn)}") AS bucket, SUM("${Prisma.raw(amountColumn)}") AS value
      FROM "${Prisma.raw(table)}"
      WHERE ${Prisma.join(filters, " AND ")}
      GROUP BY bucket
      ORDER BY bucket ASC
    `
  );
  return new Map(rows.map(r => [bucketLabel(new Date(r.bucket), q.granularity), Number(r.value ?? 0)]));
}

// ticket_order.total/quantity are always the ORIGINAL purchase — never
// shrunk by a refund (see the schema comment on TicketOrder.refundedQuantity)
// — so ticket revenue needs each row's own unitPrice * refundedQuantity
// subtracted out, which a plain _sum aggregate can't express.
async function ticketRevenueAgg(q: AnalyticsQuery): Promise<number> {
  const filters: Prisma.Sql[] = [
    Prisma.sql`"createdAt" >= ${q.from}`,
    Prisma.sql`"createdAt" <= ${q.to}`,
    Prisma.sql`"status" != 'Refunded'`,
    ...(q.festivalId ? [Prisma.sql`"festivalId" = ${q.festivalId}`] : []),
  ];
  const [row] = await prisma.$queryRaw<{ value: unknown }[]>(
    Prisma.sql`SELECT COALESCE(SUM("total" - "unitPrice" * "refundedQuantity"), 0) AS value FROM "ticket_order" WHERE ${Prisma.join(filters, " AND ")}`
  );
  return Number(row?.value ?? 0);
}

async function ticketRevenueTrend(q: AnalyticsQuery) {
  const filters: Prisma.Sql[] = [
    Prisma.sql`"createdAt" >= ${q.from}`,
    Prisma.sql`"createdAt" <= ${q.to}`,
    Prisma.sql`"status" != 'Refunded'`,
    ...(q.festivalId ? [Prisma.sql`"festivalId" = ${q.festivalId}`] : []),
  ];
  const rows = await prisma.$queryRaw<{ bucket: Date; value: unknown }[]>(
    Prisma.sql`
      SELECT date_trunc(${q.granularity}, "createdAt") AS bucket, SUM("total" - "unitPrice" * "refundedQuantity") AS value
      FROM "ticket_order"
      WHERE ${Prisma.join(filters, " AND ")}
      GROUP BY bucket
      ORDER BY bucket ASC
    `
  );
  return new Map(rows.map(r => [bucketLabel(new Date(r.bucket), q.granularity), Number(r.value ?? 0)]));
}

export async function getRevenueAnalytics(q: AnalyticsQuery) {
  const festivalFilter = q.festivalId ? { festivalId: q.festivalId } : {};

  const [
    submissionAgg,
    ticketRevenue,
    donationAgg,
    marketingAgg,
    membershipAgg,
    designTxAgg,
    submissionTrend,
    ticketTrend,
    donationTrend,
  ] = await Promise.all([
    prisma.submission.aggregate({ where: { submittedAt: { gte: q.from, lte: q.to }, ...festivalFilter }, _sum: { totalPaid: true } }),
    ticketRevenueAgg(q),
    prisma.donation.aggregate({ where: { createdAt: { gte: q.from, lte: q.to }, ...festivalFilter }, _sum: { amount: true } }),
    prisma.marketingBooking.aggregate({ where: { createdAt: { gte: q.from, lte: q.to }, status: "approved", ...(q.festivalId ? { festivalId: q.festivalId } : {}) }, _sum: { price: true } }),
    prisma.membershipSubscription.aggregate({ where: { purchasedAt: { gte: q.from, lte: q.to } }, _sum: { amount: true } }),
    prisma.organizerTransaction.aggregate({ where: { date: { gte: q.from, lte: q.to }, type: "Design Services", status: { in: ["Received", "Paid"] } }, _sum: { amount: true } }),
    bucketedSum("submission", "submittedAt", "totalPaid", q),
    ticketRevenueTrend(q),
    bucketedSum("donation", "createdAt", "amount", q),
  ]);

  const submissionRevenue = Number(submissionAgg._sum.totalPaid ?? 0);
  const donationRevenue = Number(donationAgg._sum.amount ?? 0);
  const marketingRevenue = Number(marketingAgg._sum.price ?? 0);
  const membershipRevenue = Number(membershipAgg._sum.amount ?? 0);
  const designRevenue = Number(designTxAgg._sum.amount ?? 0);

  const gross = submissionRevenue + ticketRevenue + donationRevenue + marketingRevenue + membershipRevenue + designRevenue;

  // Trend combines the three highest-volume, unambiguous sources
  // (submissions/tickets/donations) — marketing/membership/design are
  // shown as totals only, since bucketing every source would make the
  // trend chart unreadable past 3 series.
  const buckets = Array.from(new Set([...submissionTrend.keys(), ...ticketTrend.keys(), ...donationTrend.keys()])).sort();
  const trend = buckets.map(b => ({
    bucket: b,
    submissions: submissionTrend.get(b) ?? 0,
    tickets: ticketTrend.get(b) ?? 0,
    donations: donationTrend.get(b) ?? 0,
  }));

  return {
    gross,
    breakdown: {
      submissions: submissionRevenue,
      tickets: ticketRevenue,
      donations: donationRevenue,
      marketing: marketingRevenue,
      memberships: membershipRevenue,
      design: { amount: designRevenue, approximate: true },
    },
    trend,
  };
}

export type RevenueAnalytics = Awaited<ReturnType<typeof getRevenueAnalytics>>;
