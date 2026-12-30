import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { DEFAULT_COMMISSION_RATE, commissionRateFor } from "@/lib/admin-shared";

const TREND_DAYS = 30;

type DayRow = { day: Date; value: unknown };

/** Zero-fills a raw `date_trunc('day', ...)` grouped query into a fixed
 * TREND_DAYS-length array aligned to `days` (oldest first, today last). */
function bucketByDay(days: string[], rows: DayRow[]): number[] {
  const byDay = new Map(rows.map(r => [r.day.toISOString().slice(0, 10), Number(r.value ?? 0)]));
  return days.map(d => byDay.get(d) ?? 0);
}

function last30Days(): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = TREND_DAYS - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export async function GET() {
  const { error } = await requireChannelPermission("dashboard", "view");
  if (error) return error;

  const trendStart = new Date(Date.now() - TREND_DAYS * 24 * 60 * 60 * 1000);
  const now = new Date();
  const last7Start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const prev7Start = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

  const [
    totalFestivals,
    approvedFestivals,
    suspendedFestivals,
    pendingFestivals,
    totalUsers,
    totalCreators,
    totalOrganizers,
    suspendedUsers,
    totalSubmissions,
    submissionAgg,
    ticketActiveRevenueRows,
    festivalsWithRate,
    genreCounts,
    creatorTierCounts,
    organizerTierCounts,
    usersLast7,
    usersPrev7,
    festivalsLast7,
    festivalsPrev7,
    submissionsLast7,
    submissionsPrev7,
    creatorVerifPending,
    organizerVerifPending,
    venueVerifPending,
    accreditationVerifPending,
    festivalSlugPending,
    creatorUsernamePending,
    projectSlugPending,
    ticketUrlPending,
    supportUnread,
    marketingPending,
    designServicesPending,
    membershipCancellationsPending,
    feedbackNew,
    recentActivity,
    submissionTrendRows,
    ticketTrendRows,
    userTrendRows,
    festivalTrendRows,
    submissionCountTrendRows,
  ] = await Promise.all([
    prisma.festival.count(),
    prisma.festival.count({ where: { approvalStatus: "approved", suspended: false } }),
    prisma.festival.count({ where: { suspended: true } }),
    prisma.festival.count({ where: { approvalStatus: "pending" } }),
    prisma.user.count(),
    prisma.user.count({ where: { role: "creator" } }),
    prisma.user.count({ where: { hasOrganizerAccount: true } }),
    prisma.user.count({ where: { suspended: true } }),
    prisma.submission.count(),
    prisma.submission.aggregate({ _sum: { totalPaid: true } }),
    // ticket_order.total is always the ORIGINAL purchase — never shrunk by a
    // refund (see the schema comment on TicketOrder.refundedQuantity) — so
    // active revenue needs each row's own unitPrice * refundedQuantity
    // subtracted out, which a plain _sum aggregate can't express.
    prisma.$queryRaw<{ value: unknown }[]>`SELECT COALESCE(SUM("total" - "unitPrice" * "refundedQuantity"), 0) AS value FROM "ticket_order"`,
    prisma.festival.findMany({ select: { id: true, commissionRate: true } }),
    prisma.festivalCategory.groupBy({ by: ["name"], _count: { name: true }, orderBy: { _count: { name: "desc" } }, take: 5 }),
    prisma.user.groupBy({ by: ["creatorMembership"], _count: true }),
    prisma.user.groupBy({ by: ["organizerMembership"], _count: true }),
    prisma.user.count({ where: { createdAt: { gte: last7Start } } }),
    prisma.user.count({ where: { createdAt: { gte: prev7Start, lt: last7Start } } }),
    prisma.festival.count({ where: { createdAt: { gte: last7Start } } }),
    prisma.festival.count({ where: { createdAt: { gte: prev7Start, lt: last7Start } } }),
    prisma.submission.count({ where: { submittedAt: { gte: last7Start } } }),
    prisma.submission.count({ where: { submittedAt: { gte: prev7Start, lt: last7Start } } }),
    prisma.creatorVerificationRequest.count({ where: { status: "pending" } }),
    prisma.organizerVerificationRequest.count({ where: { status: "pending" } }),
    prisma.festivalVenueVerification.count({ where: { status: "pending" } }),
    prisma.festivalAccreditationVerification.count({ where: { status: "pending" } }),
    prisma.festivalSlugChangeRequest.count({ where: { status: "pending" } }),
    prisma.creatorUsernameChangeRequest.count({ where: { status: "pending" } }),
    prisma.projectSlugChangeRequest.count({ where: { status: "pending" } }),
    prisma.festivalTicketUrlChangeRequest.count({ where: { status: "pending" } }),
    prisma.supportTicket.count({ where: { unreadForAdmin: true } }),
    prisma.marketingBooking.count({ where: { status: "pending" } }),
    prisma.designServiceRequest.count({ where: { status: "New" } }),
    prisma.membershipSubscription.count({ where: { cancellationStatus: "Pending" } }),
    prisma.feedback.count({ where: { status: "new" } }),
    prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      select: { summary: true, actorName: true, category: true, createdAt: true },
    }),
    prisma.$queryRaw<DayRow[]>`SELECT date_trunc('day', "submittedAt") AS day, SUM("totalPaid") AS value FROM "submission" WHERE "submittedAt" >= ${trendStart} GROUP BY day`,
    prisma.$queryRaw<DayRow[]>`SELECT date_trunc('day', "createdAt") AS day, SUM("total" - "unitPrice" * "refundedQuantity") AS value FROM "ticket_order" WHERE "createdAt" >= ${trendStart} AND "status" != 'Refunded' GROUP BY day`,
    prisma.$queryRaw<DayRow[]>`SELECT date_trunc('day', "createdAt") AS day, COUNT(*) AS value FROM "user" WHERE "createdAt" >= ${trendStart} GROUP BY day`,
    prisma.$queryRaw<DayRow[]>`SELECT date_trunc('day', "createdAt") AS day, COUNT(*) AS value FROM "festival" WHERE "createdAt" >= ${trendStart} GROUP BY day`,
    prisma.$queryRaw<DayRow[]>`SELECT date_trunc('day', "submittedAt") AS day, COUNT(*) AS value FROM "submission" WHERE "submittedAt" >= ${trendStart} GROUP BY day`,
  ]);

  const submissionRevenue = Number(submissionAgg._sum.totalPaid ?? 0);
  const ticketRevenue = Number(ticketActiveRevenueRows[0]?.value ?? 0);
  const grossRevenue = submissionRevenue + ticketRevenue;

  // Commission is computed per-festival using its override rate (or the
  // platform default) against that festival's own submission-fee revenue —
  // ticket sales are not commissioned.
  const submissionsByFestival = await prisma.submission.groupBy({
    by: ["festivalId"],
    _sum: { totalPaid: true },
  });
  const rateByFestival = new Map(festivalsWithRate.map(f => [f.id, commissionRateFor(f.commissionRate)]));
  const commissionEarned = submissionsByFestival.reduce((sum, row) => {
    const paid = Number(row._sum.totalPaid ?? 0);
    const rate = rateByFestival.get(row.festivalId) ?? DEFAULT_COMMISSION_RATE;
    return sum + (paid * rate) / 100;
  }, 0);

  const days = last30Days();
  const submissionRevenueTrend = bucketByDay(days, submissionTrendRows);
  const ticketRevenueTrend = bucketByDay(days, ticketTrendRows);
  const newUsersTrend = bucketByDay(days, userTrendRows);
  const newFestivalsTrend = bucketByDay(days, festivalTrendRows);
  const newSubmissionsTrend = bucketByDay(days, submissionCountTrendRows);

  const sum = (arr: number[]) => arr.reduce((a, b) => a + b, 0);
  const revenueLast7 = sum(submissionRevenueTrend.slice(-7)) + sum(ticketRevenueTrend.slice(-7));
  const revenuePrev7 = sum(submissionRevenueTrend.slice(-14, -7)) + sum(ticketRevenueTrend.slice(-14, -7));

  const deltaPct = (last: number, prev: number) => (prev ? ((last - prev) / prev) * 100 : last > 0 ? 100 : 0);

  const tierCounts = (rows: { _count: number }[], tiers: string[]) => {
    const out = { free: 0, pro: 0, premium: 0 };
    rows.forEach((r, i) => {
      const tier = tiers[i];
      if (tier === "pro" || tier === "premium") out[tier] += r._count;
      else out.free += r._count;
    });
    return out;
  };

  return NextResponse.json({
    data: {
      festivals: {
        total: totalFestivals,
        active: approvedFestivals,
        pending: pendingFestivals,
        suspended: suspendedFestivals,
      },
      users: {
        total: totalUsers,
        creators: totalCreators,
        organizers: totalOrganizers,
        suspended: suspendedUsers,
      },
      submissions: {
        total: totalSubmissions,
      },
      revenue: {
        submissionRevenue,
        ticketRevenue,
        gross: grossRevenue,
        commissionEarned,
        defaultCommissionRate: DEFAULT_COMMISSION_RATE,
      },
      topCategories: genreCounts.map(g => ({ name: g.name, count: g._count.name })),
      kpis: {
        users: { total: totalUsers, deltaPct: deltaPct(usersLast7, usersPrev7) },
        festivals: { total: totalFestivals, deltaPct: deltaPct(festivalsLast7, festivalsPrev7) },
        submissions: { total: totalSubmissions, deltaPct: deltaPct(submissionsLast7, submissionsPrev7) },
        revenue: { total: grossRevenue, deltaPct: deltaPct(revenueLast7, revenuePrev7) },
      },
      trend: {
        days,
        submissionRevenue: submissionRevenueTrend,
        ticketRevenue: ticketRevenueTrend,
        newUsers: newUsersTrend,
        newFestivals: newFestivalsTrend,
        newSubmissions: newSubmissionsTrend,
      },
      membershipTiers: {
        creator: tierCounts(creatorTierCounts, creatorTierCounts.map(r => r.creatorMembership)),
        organizer: tierCounts(organizerTierCounts, organizerTierCounts.map(r => r.organizerMembership)),
      },
      actionQueue: {
        verifications: creatorVerifPending + organizerVerifPending + venueVerifPending + accreditationVerifPending,
        urlRequests: festivalSlugPending + creatorUsernamePending + projectSlugPending + ticketUrlPending,
        support: supportUnread,
        marketingRequests: marketingPending,
        designServices: designServicesPending,
        memberships: membershipCancellationsPending,
        feedback: feedbackNew,
      },
      recentActivity: recentActivity.map(a => ({
        summary: a.summary,
        actorName: a.actorName,
        category: a.category,
        createdAt: a.createdAt.toISOString(),
      })),
    },
  });
}
