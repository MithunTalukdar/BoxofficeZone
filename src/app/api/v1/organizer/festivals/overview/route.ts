import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";
import { canOpenOrganizerSection } from "@/app/organizer-dashboard/components/navPermissionMap";
import type { RolePermissions } from "@/lib/organizer-roles";
import { computeFestivalOperationalSummary } from "@/lib/server/festival-summary";
import { daysBetween } from "@/lib/date-days-until";
import type { OrgNavSection } from "@/app/organizer-dashboard/components/types";
import { parseCurrencyCode, getCurrencySymbol } from "@/lib/currency";
import { getExchangeRate } from "@/lib/server/geo-currency";

const DAY_MS = 24 * 60 * 60 * 1000;
const SELECTED_STATUSES = [
  "Selected",
  "Finalist",
  "Semi-Finalist",
  "Quarter-Finalist",
  "Award/Prize Winner",
  "Winner",
  "Nominee",
  "Honourable Mention",
];
const WINNER_STATUSES = ["Award/Prize Winner", "Winner"];

// Flat platform commission — mirrors the Payouts / Finance section
// (src/lib/server/festival-payout-tracking.ts). Archived editions don't store a
// net figure, so lifetime "net" is derived from gross at this rate.
const LIFETIME_COMMISSION_RATE = 0.05;

function fmt(d: Date | null) {
  if (!d) return null;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
function daysUntil(d: Date | null, now: Date) {
  if (!d) return null;
  return daysBetween(now, d);
}
function pct(part: number, total: number) {
  if (!total) return 0;
  return Math.round((part / total) * 1000) / 10;
}
function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

// Festival lifecycle has no dedicated status enum — it's inferred from the dates
// organizers already set. Boundaries: pre-open => Draft, up to submission close =>
// Open, up to results => Judging, up to event end => Closed, then Completed, and
// Archived once the event ended more than a year ago (no explicit archive flag yet).
function computeStatus(f: {
  visibility: string;
  openDate: Date | null;
  submissionCloseDate: Date | null;
  resultPublishDate: Date | null;
  eventEndDate: Date | null;
}, now: Date) {
  if (f.visibility === "draft" || !f.openDate || now < f.openDate) return "Draft" as const;
  if (f.submissionCloseDate && now < f.submissionCloseDate) return "Open" as const;
  if (f.resultPublishDate && now < f.resultPublishDate) return "Judging" as const;
  if (f.eventEndDate && now < f.eventEndDate) return "Closed" as const;
  if (f.eventEndDate) {
    const archivedAfter = new Date(f.eventEndDate.getTime() + 365 * DAY_MS);
    return now > archivedAfter ? ("Archived" as const) : ("Completed" as const);
  }
  return "Closed" as const;
}

export type FestivalOverviewResponse = ReturnType<typeof buildOverview> extends Promise<infer T> ? T : never;

const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

const ARCHIVE_OVERVIEW_SELECT = {
  id: true,
  name: true,
  editionLabel: true,
  archivedAt: true,
  festivalStartedAt: true,
  festivalEndedAt: true,
  totalSubmissions: true,
  totalSelected: true,
  totalTicketOrders: true,
  totalTicketsSold: true,
  totalSubmissionRevenue: true,
  totalTicketRevenue: true,
  totalDonationAmount: true,
} as const;

type ArchiveOverviewRow = {
  id: string;
  name: string;
  editionLabel: string | null;
  archivedAt: Date;
  festivalStartedAt: Date | null;
  festivalEndedAt: Date | null;
  totalSubmissions: number;
  totalSelected: number;
  totalTicketOrders: number;
  totalTicketsSold: number;
  totalSubmissionRevenue: unknown;
  totalTicketRevenue: unknown;
  totalDonationAmount: unknown;
};

async function buildOverview(organizerId: string, permissions: RolePermissions, isOwner: boolean) {
  const base = await getOrganizerFestival(organizerId);
  if (!base) return null;

  const canFestivals = permissions.festivals !== "none";
  const canSubmissions = permissions.submissions !== "none";
  const canJudges = permissions.judges !== "none";
  const canResults = permissions.results !== "none";
  const canTicketing = permissions.ticketing !== "none";
  const canAttendees = permissions.attendees !== "none";
  const canFinance = permissions.finance !== "none";
  const canSeeSubs = canSubmissions || canFestivals || canFinance;
  const canSeeTickets = canTicketing || canAttendees || canFinance || canFestivals;
  const canSeeLifetime = canFestivals || canFinance;
  const canSeeJudges = canJudges || canFestivals || canFinance;

  const [festival, submissions, judges, ticketTypes, ticketOrders, reviews, results, currentSummary, archives, donations] = await Promise.all([
    prisma.festival.findUnique({
      where: { id: base.id },
      include: {
        categories: { orderBy: { sortOrder: "asc" } },
        deadlines: { orderBy: { sortOrder: "asc" } },
        venues: { select: { id: true } },
      },
    }),
    canSeeSubs
      ? prisma.submission.findMany({
          where: { festivalId: base.id },
          include: {
            project: { select: { title: true, coverImage: true } },
            creator: { select: { name: true } },
            judge: { select: { name: true, acceptedAt: true } },
            category: { select: { name: true } },
            categoryFees: true,
            downloadRequest: true,
          },
          orderBy: { submittedAt: "desc" },
        })
      : Promise.resolve([]),
    canSeeJudges
      ? prisma.judge.findMany({
          where: { festivalId: base.id },
          include: { submissions: { select: { selectionStatus: true } } },
        })
      : Promise.resolve([]),
    canSeeTickets
      ? prisma.ticketType.findMany({
          where: { festivalId: base.id },
          include: { orders: { select: { quantity: true, refundedQuantity: true, status: true } } },
        })
      : Promise.resolve([]),
    canSeeTickets
      ? prisma.ticketOrder.findMany({
          where: { festivalId: base.id },
          include: { ticketType: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
    canSubmissions || canFestivals
      ? prisma.review.findMany({ where: { festivalId: base.id } })
      : Promise.resolve([]),
    canResults || canFestivals || canSubmissions
      ? prisma.festivalResult.findMany({ where: { festivalId: base.id }, orderBy: { publishedAt: "desc" } })
      : Promise.resolve([]),
    canSeeLifetime ? computeFestivalOperationalSummary(base.id) : Promise.resolve(null),
    canSeeLifetime
      ? prisma.festivalArchive.findMany({
          where: { organizerId },
          orderBy: { archivedAt: "desc" },
          select: ARCHIVE_OVERVIEW_SELECT,
        })
      : Promise.resolve([]),
    canFinance
      ? prisma.donation.findMany({
          where: { festivalId: base.id },
          select: { createdAt: true, amount: true, status: true, currency: true },
        })
      : Promise.resolve([]),
  ]);
  if (!festival) return null;

  // Organizer verification (admin-approved) drives the "Verified" badge on the header.
  const organizerProfile = await prisma.organizerProfile.findUnique({
    where: { userId: organizerId },
    select: { isVerified: true },
  });

  // Every row (submission / ticket order / donation) is stored in the currency
  // it was actually paid in, which can differ from the festival's own currency
  // (e.g. a USD buyer on an INR festival). Normalise everything the dashboard
  // sums into the festival's currency so the totals aren't a mix of units. A
  // missed rate lookup falls back to 1 (no conversion) rather than failing.
  const festivalCur = parseCurrencyCode(festival.currency);
  const festivalSymbol = getCurrencySymbol(festivalCur);
  const toFestRate = new Map<string, number>();
  const srcCurrencies = new Set<string>([
    ...submissions.map((s) => parseCurrencyCode(s.currency)),
    ...ticketOrders.map((o) => parseCurrencyCode(o.currency)),
    ...donations.map((d) => parseCurrencyCode(d.currency)),
  ]);
  await Promise.all(
    [...srcCurrencies].map(async (c) => {
      toFestRate.set(c, (await getExchangeRate(c, festivalCur)) ?? 1);
    }),
  );
  // The organizer ledger (transactions / finance report) is USD-denominated;
  // the dashboard converts it to the festival currency with this rate. null
  // when the lookup fails, so the client can fall back to showing USD.
  const usdToFestivalRate = canFinance
    ? (festivalCur === "USD" ? 1 : await getExchangeRate("USD", festivalCur))
    : null;
  const cv = (amount: number, cur: string | null | undefined) => amount * (toFestRate.get(parseCurrencyCode(cur)) ?? 1);
  const convSubs = submissions.map((s) => ({ submittedAt: s.submittedAt, totalPaid: cv(Number(s.totalPaid ?? 0), s.currency) }));
  const convOrders = ticketOrders.map((o) => ({ createdAt: o.createdAt, total: cv(Number(o.total ?? 0), o.currency), cancelledAt: o.cancelledAt }));
  const convDonations = donations.map((d) => ({ createdAt: d.createdAt, amount: cv(Number(d.amount ?? 0), d.currency), status: d.status }));

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const status = computeStatus(festival, now);

  // ── Submission snapshot (real) ────────────────────────────────
  const newToday = submissions.filter((s) => s.submittedAt >= startOfToday).length;
  const pendingReview = submissions.filter((s) => s.selectionStatus === "Under Review" && !s.judgeId).length;
  const inJudging = submissions.filter((s) => s.selectionStatus === "Under Review" && !!s.judgeId).length;
  const selected = submissions.filter((s) => SELECTED_STATUSES.includes(s.selectionStatus)).length;
  const rejected = submissions.filter((s) => s.selectionStatus === "Not Selected").length;
  const withdrawn = submissions.filter((s) => s.isArchived).length;
  const pendingDownloads = submissions.filter((s) => s.downloadRequest?.status === "Pending").length;
  const lateSubmissions = submissions.filter((s) => s.deadlineAt && s.submittedAt > s.deadlineAt).length;
  const incompleteSubmissions = submissions.filter((s) => s.categoryFees.length === 0).length;

  const submissionSnapshot = {
    newToday,
    pendingReview,
    inJudging,
    selected,
    rejected,
    withdrawn,
    needAttention: pendingDownloads,
    lateSubmission: lateSubmissions,
    incompleteSubmission: incompleteSubmissions,
  };

  // ── Insights (real, with one clearly-sample metric) ───────────
  const countryCounts = new Map<string, number>();
  for (const s of submissions) {
    if (!s.country) continue;
    countryCounts.set(s.country, (countryCounts.get(s.country) ?? 0) + 1);
  }
  const topCountries = [...countryCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([country, count]) => ({ country, count }));

  const geography = {
    countries: canSubmissions || canFestivals
      ? [...countryCounts.entries()].map(([country, count]) => ({ country, count }))
      : [],
    submissions: canSubmissions
      ? submissions
          .filter((s) => s.country)
          .map((s) => ({
            project: s.project.title,
            poster: s.project.coverImage ?? null,
            creator: s.creator.name,
            city: s.city,
            country: s.country as string,
            date: fmt(s.submittedAt),
            status: s.selectionStatus,
          }))
      : [],
  };

  const categoryCounts = new Map<string, number>();
  for (const s of submissions) {
    if (!s.category?.name) continue;
    categoryCounts.set(s.category.name, (categoryCounts.get(s.category.name) ?? 0) + 1);
  }
  const bestCategory = [...categoryCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  const leastActiveCategory =
    festival.categories.length > 1
      ? festival.categories
          .map((c) => ({ name: c.name, count: categoryCounts.get(c.name) ?? 0 }))
          .sort((a, b) => a.count - b.count)[0]
      : null;

  const last30 = submissions.filter((s) => s.submittedAt >= new Date(now.getTime() - 30 * DAY_MS)).length;
  const prev30 = submissions.filter(
    (s) => s.submittedAt >= new Date(now.getTime() - 60 * DAY_MS) && s.submittedAt < new Date(now.getTime() - 30 * DAY_MS),
  ).length;
  const growthPct = prev30 === 0 ? (last30 > 0 ? 100 : 0) : Math.round(((last30 - prev30) / prev30) * 100);

  const totalPaidSum = submissions.reduce((sum, s) => sum + cv(Number(s.totalPaid), s.currency), 0);
  const submissionPlatformFees = Math.round(submissions.reduce((sum, s) => sum + cv(Number(s.platformFeeAmount), s.currency), 0) * 100) / 100;
  const avgSubmissionFee = submissions.length ? Math.round((totalPaidSum / submissions.length) * 100) / 100 : 0;
  const selectionRate = pct(selected, submissions.length);

  const insights = {
    topCountries,
    bestCategory,
    leastActiveCategory: leastActiveCategory?.count === 0 ? null : leastActiveCategory,
    growthPct,
    avgSubmissionFee: canFinance ? avgSubmissionFee : null,
    selectionRate,
  };

  // ── Timeline (real) ────────────────────────────────────────────
  type TimelineItem = { label: string; date: Date | null; state: "past" | "current" | "upcoming" };
  const rawTimeline: TimelineItem[] = [
    { label: "Festival Published", date: festival.createdAt, state: "past" },
    ...festival.deadlines.map((d, i) => ({ label: d.title || `Deadline ${i + 1}`, date: d.date, state: "past" as const })),
    { label: "Notification Date", date: festival.notificationDate, state: "past" as const },
    { label: "Screening", date: festival.eventStartDate, state: "past" as const },
    { label: "Awards Night", date: festival.resultPublishDate, state: "past" as const },
    { label: "Completed", date: festival.eventEndDate, state: "past" as const },
  ];
  let markedCurrent = false;
  const timeline = rawTimeline
    .map((item) => {
      if (!item.date) return { ...item, state: "upcoming" as const };
      if (item.date > now) return item;
      return { ...item, state: "past" as const };
    })
    .map((item) => {
      if (!markedCurrent && (item.state === "upcoming" || !item.date)) {
        markedCurrent = true;
        return { ...item, state: "current" as const };
      }
      return item;
    })
    .map((item) => ({ label: item.label, date: item.date ? item.date.toISOString() : null, dateLabel: fmt(item.date), state: item.state }));

  // ── Ticket snapshot (real, one untracked metric) ───────────────
  // ticketOrders' quantity/total/platformFeeAmount are always the ORIGINAL
  // purchase — never shrunk by a refund (see the schema comment on
  // TicketOrder.refundedQuantity) — so revenue/sold figures are derived from
  // the still-active (unrefunded) share instead of filtering to "Confirmed"
  // only, which would silently drop a Partially Refunded order's remaining
  // active portion.
  const activeShare = (quantity: number, refundedQuantity: number) => (quantity > 0 ? (quantity - refundedQuantity) / quantity : 0);
  // Historical "a purchase happened" feed (below) still excludes fully
  // Refunded orders — a since-fully-refunded booking isn't worth surfacing
  // as recent activity — but keeps Partially Refunded ones, since some of it
  // is still a real, active sale.
  const confirmedOrders = ticketOrders.filter((o) => o.status !== "Refunded");
  const ticketRevenue = ticketOrders.reduce((sum, o) => sum + cv(Number(o.total), o.currency) * activeShare(o.quantity, o.refundedQuantity), 0);
  // Real BoxOfficeZone fee kept across still-active ticket sales (0 for free
  // tickets / Standard-tier hosts) — used in the financials block below
  // instead of a flat estimate.
  const ticketPlatformFees = Math.round(ticketOrders.reduce((sum, o) => sum + cv(Number(o.platformFeeAmount), o.currency) * activeShare(o.quantity, o.refundedQuantity), 0) * 100) / 100;
  const todaysSales = ticketOrders
    .filter((o) => o.createdAt >= startOfToday)
    .reduce((sum, o) => sum + cv(Number(o.total), o.currency) * activeShare(o.quantity, o.refundedQuantity), 0);
  const totalCapacity = ticketTypes.reduce((sum, t) => sum + t.quantity, 0);
  const totalSold = ticketTypes.reduce(
    (sum, t) => sum + t.orders.reduce((s, o) => s + (o.quantity - o.refundedQuantity), 0),
    0,
  );
  const occupancy = totalCapacity ? pct(totalSold, totalCapacity) : null;
  const popularTicket = ticketTypes
    .map((t) => ({ name: t.name, sold: t.orders.reduce((s, o) => s + (o.quantity - o.refundedQuantity), 0) }))
    .sort((a, b) => b.sold - a.sold)[0];
  const refundCount = ticketOrders.filter((o) => o.status === "Refunded" || o.status === "Partially Refunded").length;

  const ticketSnapshot = canSeeTickets
    ? {
        revenue: canFinance ? Math.round(ticketRevenue * 100) / 100 : null,
        todaysSales: canFinance ? Math.round(todaysSales * 100) / 100 : null,
        occupancy,
        mostPopularTicket: totalSold > 0 ? popularTicket?.name ?? null : null,
        refunds: canTicketing || canFinance ? refundCount : null,
        hasTickets: ticketTypes.length > 0,
      }
    : null;

  // ── Judge summary (real, no scoring rubric exists yet) ─────────
  const judgeAssignedCount = judges.length;
  const judgeCompleted = judges.reduce((sum, j) => sum + j.submissions.filter((s) => s.selectionStatus !== "Under Review").length, 0);
  const judgePending = judges.reduce((sum, j) => sum + j.submissions.filter((s) => s.selectionStatus === "Under Review").length, 0);
  const delayedReviews = submissions.filter(
    (s) => s.judgeId && s.selectionStatus === "Under Review" && s.submittedAt < new Date(now.getTime() - 14 * DAY_MS),
  ).length;

  const activeSubs = submissions.filter((s) => !s.isArchived);
  const assignedSubs = activeSubs.filter((s) => !!s.judgeId);
  const scoredSubs = assignedSubs.filter((s) => !!s.scoredAt).length;

  const judgeSummary = {
    assigned: judgeAssignedCount,
    pendingReviews: judgePending,
    completedReviews: judgeCompleted,
    delayedReviews,
    // Judging progress over live (non-withdrawn) submissions: how many have a
    // judge, how many of those the judge has actually scored, and how many
    // are still waiting on a score.
    totalSubmissions: activeSubs.length,
    assignedSubmissions: assignedSubs.length,
    scoredSubmissions: scoredSubs,
    awaitingScore: assignedSubs.length - scoredSubs,
  };

  const judgeList = judges.map((j) => ({
    id: j.id,
    name: j.name,
    specialization: j.specialization,
    isActive: j.isActive,
    accepted: !!j.acceptedAt,
    assigned: j.submissions.length,
    completed: j.submissions.filter((s) => s.selectionStatus !== "Under Review").length,
  }));

  // ── Awards progress (real) ─────────────────────────────────────
  const nomineeCount = selected;
  const winnerCount = submissions.filter((s) => WINNER_STATUSES.includes(s.selectionStatus)).length;
  const certificatesReady = submissions.filter((s) => s.hasCertificate).length;
  const latestResult = results[0] ?? null;

  const awardsProgress = {
    categories: festival.categories.length,
    nominees: nomineeCount,
    winners: winnerCount,
    certificatesReady,
    resultsPublished: results.length > 0,
    announcementDate: fmt(festival.resultPublishDate),
    latestResultTitle: latestResult?.title ?? null,
  };

  // ── Financials (real revenue, clearly-estimated remainder) ─────
  const submissionRevenue = Math.round(totalPaidSum * 100) / 100;
  const ticketRevenueRounded = Math.round(ticketRevenue * 100) / 100;
  const totalRealRevenue = submissionRevenue + ticketRevenueRounded;
  // Real BoxOfficeZone fees kept across both revenue streams.
  const platformFeeEstimate = Math.round((ticketPlatformFees + submissionPlatformFees) * 100) / 100;
  const estimatedTax = Math.round(totalRealRevenue * 0.08 * 100) / 100;
  const pendingPayoutEstimate = Math.round(totalRealRevenue * 0.3 * 100) / 100;
  const availableBalance = Math.round((totalRealRevenue - platformFeeEstimate - estimatedTax - pendingPayoutEstimate) * 100) / 100;

  const financials = canFinance
    ? {
        submissionRevenue,
        ticketRevenue: ticketRevenueRounded,
        marketingRevenue: 0,
        sponsorRevenue: 0,
        platformFees: platformFeeEstimate,
        taxes: estimatedTax,
        pendingPayout: pendingPayoutEstimate,
        availableBalance: Math.max(0, availableBalance),
      }
    : null;

  // ── Recent submissions (real, for dashboard table) ─────────────
  const recentSubmissions = canSubmissions
    ? submissions.slice(0, 8).map((s) => ({
        id: s.id,
        project: s.project.title,
        poster: s.project.coverImage ?? null,
        creator: s.creator.name,
        category: s.category.name,
        date: fmt(s.submittedAt),
        fee: canFinance ? Math.round(cv(Number(s.totalPaid), s.currency) * 100) / 100 : null,
        status: s.selectionStatus,
        country: s.country,
        city: s.city,
      }))
    : [];

  // ── Ticket type breakdown (real, for dashboard ticket panel) ───
  const ticketTypeBreakdown = canSeeTickets
    ? ticketTypes.map((t) => {
        const sold = t.orders.reduce((s, o) => s + (o.quantity - o.refundedQuantity), 0);
        const price = Number(t.price);
        return {
          id: t.id,
          label: t.name,
          price: canTicketing || canFinance ? price : null,
          sold,
          total: t.quantity,
          revenue: canFinance ? Math.round(sold * price * 100) / 100 : null,
        };
      })
    : [];

  // ── Recent transactions (real, merged from submission fees + ticket orders) ──
  type TxnItem = { date: Date; description: string; amount: number; type: "Income" | "Payout" | "Expense"; status: string; method: string };
  const transactions: TxnItem[] = [];
  for (const s of submissions) {
    if (Number(s.totalPaid) > 0) {
      transactions.push({
        date: s.submittedAt,
        description: `Submission Fee - ${s.project.title}`,
        amount: Math.round(cv(Number(s.totalPaid), s.currency) * 100) / 100,
        type: "Income",
        status: "Completed",
        method: "Online",
      });
    }
  }
  for (const o of ticketOrders) {
    // o.quantity/o.total are always the ORIGINAL purchase — never shrunk by
    // a refund (see the schema comment on TicketOrder.refundedQuantity) — so
    // the sale is always shown at its real, original amount, with a separate
    // dated Refund line (below) for whatever's since come back. The two are
    // independent dated events, not meant to be netted against each other
    // here — this is an activity-style feed, not a running balance.
    if (o.quantity > 0) {
      transactions.push({
        date: o.createdAt,
        description: `Ticket Sale - ${o.ticketType.name} x${o.quantity}`,
        amount: Math.round(cv(Number(o.total), o.currency) * 100) / 100,
        type: "Income",
        status: o.status === "Confirmed" ? "Completed" : o.status,
        method: o.paymentMethod ?? "Online",
      });
    }
    if (o.cancelledAt && o.refundAmount != null) {
      transactions.push({
        date: o.cancelledAt,
        description: `Refund - ${o.ticketType.name}`,
        amount: -(Math.round(cv(Number(o.refundAmount), o.currency) * 100) / 100),
        type: "Expense",
        status: "Completed",
        method: o.paymentMethod ?? "Online",
      });
    }
  }
  const recentTransactions = canFinance
    ? transactions
        .sort((a, b) => b.date.getTime() - a.date.getTime())
        .slice(0, 10)
        .map((t) => ({
          description: t.description,
          amount: `${t.amount < 0 ? "-" : t.amount > 0 ? "+" : ""}${festivalSymbol}${Math.abs(t.amount).toFixed(2)}`,
          type: t.type,
          status: t.status,
          date: fmt(t.date),
          method: t.method,
        }))
    : [];

  // ── Activity feed (real, merged & time-sorted) ──────────────────
  type ActivityItem = { date: Date; text: string };
  const activity: ActivityItem[] = [];
  if (canSubmissions || canJudges) {
    for (const s of submissions) {
      if (canSubmissions) {
        activity.push({ date: s.submittedAt, text: `${s.creator.name} submitted "${s.project.title}"` });
        if (s.downloadRequest) {
          activity.push({ date: s.downloadRequest.requestedAt, text: `${s.creator.name} requested a download link for "${s.project.title}"` });
        }
      }
      if (canJudges && s.judge?.acceptedAt) {
        activity.push({ date: s.judge.acceptedAt, text: `${s.judge.name} accepted their judging invite` });
      }
    }
  }
  if (canTicketing || canAttendees) {
    for (const o of confirmedOrders) {
      activity.push({ date: o.createdAt, text: `${o.buyerName} bought ${o.quantity}× ${o.ticketType.name}` });
    }
  }
  if (canSubmissions) {
    for (const r of reviews) {
      activity.push({ date: r.createdAt, text: `A ${r.overall}★ review was submitted` });
    }
  }
  const activityFeed = activity
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .slice(0, 20)
    .map((a) => ({ date: a.date.toISOString(), dateLabel: fmt(a.date), text: a.text }));

  // ── Performance score (real signals only, weights rebalanced) ──
  const completenessChecks = [
    !!festival.description,
    !!festival.coverImage,
    !!festival.logo,
    festival.categories.length > 0,
    festival.deadlines.length > 0,
    festival.isOnline || festival.eventMode === "manage_only" || festival.venues.length > 0,
    !!festival.eventStartDate,
    !festival.hasTickets || ticketTypes.length > 0,
  ];
  const completeness = pct(completenessChecks.filter(Boolean).length, completenessChecks.length) / 100;
  const submissionVolume = clamp(submissions.length / 50, 0, 1);
  const reviewCompletion = judgeAssignedCount ? clamp(judgeCompleted / (judgeCompleted + judgePending || 1), 0, 1) : 0.5;
  const ticketSellThrough = ticketSnapshot?.hasTickets ? clamp((occupancy ?? 0) / 100, 0, 1) : 0.5;
  const respondedDownloads = submissions.filter((s) => s.downloadRequest && s.downloadRequest.status !== "Pending").length;
  const totalDownloadRequests = submissions.filter((s) => s.downloadRequest).length;
  const judgesAccepted = judges.filter((j) => j.acceptedAt).length;
  const responsiveness =
    totalDownloadRequests + judgeAssignedCount
      ? clamp((respondedDownloads + judgesAccepted) / (totalDownloadRequests + judgeAssignedCount || 1), 0, 1)
      : 0.5;
  const recentActivity = festival.updatedAt >= new Date(now.getTime() - 14 * DAY_MS) ? 1 : 0.3;
  const avgRating = reviews.length ? reviews.reduce((s, r) => s + r.overall, 0) / reviews.length : null;
  const publicRating = avgRating !== null ? clamp(avgRating / 5, 0, 1) : 0.6;

  const performanceScore = Math.round(
    (completeness * 0.2 +
      submissionVolume * 0.15 +
      reviewCompletion * 0.15 +
      ticketSellThrough * 0.15 +
      responsiveness * 0.15 +
      recentActivity * 0.1 +
      publicRating * 0.1) *
      100,
  );

  // ── Recommendations (rule-based, from the real stats above) ────
  const recommendations: string[] = [];
  const daysToClose = daysUntil(festival.submissionCloseDate, now);
  if (canFestivals && status === "Open" && daysToClose !== null && daysToClose <= 3 && daysToClose >= 0) {
    recommendations.push(`Submission deadline ends in ${daysToClose} day${daysToClose === 1 ? "" : "s"} — consider sending a reminder email.`);
  }
  if ((canSubmissions || canFestivals) && leastActiveCategory && leastActiveCategory.count < Math.max(1, submissions.length / Math.max(festival.categories.length, 1) / 2)) {
    recommendations.push(`Your "${leastActiveCategory.name}" category has fewer submissions than others — consider promoting it.`);
  }
  if ((canTicketing || canFinance) && ticketSnapshot?.hasTickets && occupancy !== null && occupancy < 30) {
    recommendations.push(`Ticket sales are at ${occupancy}% capacity — consider launching a discount campaign.`);
  }
  if ((canJudges || canFestivals) && judgePending > 0 && (status === "Judging" || status === "Closed")) {
    recommendations.push(`${judgePending} submission${judgePending === 1 ? "" : "s"} ${judgePending === 1 ? "is" : "are"} still awaiting judge review.`);
  }
  if (canSubmissions && pendingDownloads > 0) {
    recommendations.push(`${pendingDownloads} download request${pendingDownloads === 1 ? "" : "s"} ${pendingDownloads === 1 ? "is" : "are"} still awaiting a response from the creator.`);
  }
  if ((canSubmissions || canFestivals) && submissions.length === 0 && status === "Open") {
    recommendations.push("No submissions yet — share your festival link to start attracting entries.");
  }

  // ── Task center (real counts driving real navigable actions) ───
  const taskCenter: { label: string; count: number; action: OrgNavSection }[] = [];
  if (canSubmissions && pendingReview + inJudging > 0) taskCenter.push({ label: "Review pending submissions", count: pendingReview + inJudging, action: "submissions" });
  if (canJudges && judgeAssignedCount === 0 && submissions.length > 0) taskCenter.push({ label: "Assign judges to your submissions", count: submissions.length, action: "manage-judges" });
  if (canSubmissions && pendingDownloads > 0) taskCenter.push({ label: "Awaiting creator download response", count: pendingDownloads, action: "download-approvals" });
  if (canResults && selected > 0 && !festival.publicResults) taskCenter.push({ label: "Publish your official selection", count: selected, action: "publish-results" });
  const permittedTaskCenter = taskCenter.filter((t) => canOpenOrganizerSection(t.action, permissions));

  return {
    access: {
      canFestivals,
      canSubmissions,
      canJudges,
      canResults,
      canTicketing,
      canAttendees,
      canFinance,
      isOwner,
    },
    festival: {
      id: festival.id,
      name: festival.name,
      slug: festival.slug,
      logo: festival.logo ?? "",
      coverImage: festival.coverImage ?? "",
      visibility: festival.visibility,
      isOnline: festival.isOnline,
      isVerified: organizerProfile?.isVerified ?? false,
      status,
      currency: festival.currency,
      currencyCode: festivalCur,
      usdToFestivalRate,
    },
    overviewStats: {
      daysRemaining:
        status === "Draft" || status === "Open"
          ? daysUntil(festival.submissionCloseDate ?? festival.openDate, now)
          : status === "Judging"
            ? daysUntil(festival.resultPublishDate, now)
            : status === "Closed"
              ? daysUntil(festival.eventStartDate, now)
              : null,
      submissionDeadline: fmt(festival.submissionCloseDate),
      screeningDays:
        festival.eventStartDate && festival.eventEndDate
          ? `${fmt(festival.eventStartDate)} – ${fmt(festival.eventEndDate)}`
          : fmt(festival.eventStartDate),
      awardCeremony: fmt(festival.resultPublishDate),
      quickStats: {
        totalVisitors: null,
        totalSubmissions: canSubmissions || canFestivals ? submissions.length : null,
        totalCountries: canSubmissions || canFestivals ? countryCounts.size : null,
        revenue: canFinance ? totalRealRevenue : null,
        ticketsSold: canSeeTickets ? totalSold : null,
        sponsors: null,
        volunteers: null,
        judges: canJudges || canFestivals ? judgeAssignedCount : null,
        messages: null,
      },
    },
    insights: canSubmissions || canFestivals ? insights : null,
    geography,
    timeline: canFestivals ? timeline : [],
    submissionSnapshot: canSubmissions || canFestivals ? submissionSnapshot : null,
    ticketSnapshot,
    judgeSummary: canSeeJudges ? judgeSummary : null,
    judgeList: canJudges ? judgeList : [],
    awardsProgress: canResults || canFestivals || canSubmissions ? awardsProgress : null,
    financials,
    recentSubmissions,
    ticketTypeBreakdown,
    recentTransactions,
    activityFeed,
    recommendations: recommendations.slice(0, 5),
    taskCenter: permittedTaskCenter,
    performanceScore: canFestivals ? performanceScore : null,
    // Lifetime = every archived past edition (FestivalArchive) + this current
    // edition's live numbers. `seasons` carries one row per archived edition so
    // the dashboard can compute per-season averages, peaks and date filtering;
    // `current` is the still-running edition, kept separate so a partial season
    // doesn't drag the averages down.
    lifetime: canSeeLifetime && currentSummary
      ? buildLifetime(
          archives,
          currentSummary,
          festival,
          buildCurrentTimeline(convSubs, convOrders, convDonations, {
            includeSubmissions: canSubmissions || canFestivals,
            includeFinance: canFinance,
          }),
          { canFestivals, canTicketing, canFinance },
        )
      : null,
  };
}

function grossOf(x: { totalSubmissionRevenue: unknown; totalTicketRevenue: unknown; totalDonationAmount: unknown }) {
  return Number(x.totalSubmissionRevenue ?? 0) + Number(x.totalTicketRevenue ?? 0) + Number(x.totalDonationAmount ?? 0);
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

// Daily activity for the CURRENT edition — powers the Day / Week filters on the
// dashboard's Festival Lifetime History card. Covers the last 180 days.
function buildCurrentTimeline(
  submissions: { submittedAt: Date; totalPaid: unknown }[],
  ticketOrders: { createdAt: Date; total: unknown; cancelledAt: Date | null }[],
  donations: { createdAt: Date; amount: unknown; status: string }[],
  scope: { includeSubmissions: boolean; includeFinance: boolean },
) {
  const cutoff = Date.now() - 180 * DAY_MS;
  const byDay = new Map<string, { submissions: number; grossRevenue: number }>();
  const bump = (d: Date, subs: number, rev: number) => {
    if (d.getTime() < cutoff) return;
    const k = iso(d);
    const cur = byDay.get(k) ?? { submissions: 0, grossRevenue: 0 };
    cur.submissions += subs;
    cur.grossRevenue += rev;
    byDay.set(k, cur);
  };
  if (scope.includeSubmissions || scope.includeFinance) {
    for (const s of submissions) {
      bump(s.submittedAt, scope.includeSubmissions ? 1 : 0, scope.includeFinance ? Number(s.totalPaid ?? 0) : 0);
    }
  }
  if (scope.includeFinance) {
    for (const o of ticketOrders) if (!o.cancelledAt) bump(o.createdAt, 0, Number(o.total ?? 0));
    for (const dn of donations) if (dn.status !== "Refunded") bump(dn.createdAt, 0, Number(dn.amount ?? 0));
  }

  return Array.from(byDay.entries())
    .map(([date, v]) => ({
      date,
      submissions: scope.includeSubmissions ? v.submissions : null,
      grossRevenue: scope.includeFinance ? Math.round(v.grossRevenue * 100) / 100 : null,
      netRevenue: scope.includeFinance ? Math.round(v.grossRevenue * (1 - LIFETIME_COMMISSION_RATE) * 100) / 100 : null,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function buildLifetime(
  archives: ArchiveOverviewRow[],
  currentSummary: import("@/lib/server/festival-summary").FestivalOperationalSummary,
  festival: { name: string; eventStartDate: Date | null; eventEndDate: Date | null },
  currentTimeline: ReturnType<typeof buildCurrentTimeline>,
  scope: { canFestivals: boolean; canTicketing: boolean; canFinance: boolean },
) {
  const canSeeTicketCounts = scope.canFestivals || scope.canTicketing || scope.canFinance;
  const seasons = archives.map((a) => {
    const gross = grossOf(a);
    return {
      id: a.id,
      label: a.editionLabel?.trim() || `${a.name}${a.festivalEndedAt ? ` ${a.festivalEndedAt.getFullYear()}` : ""}`,
      archivedAt: a.archivedAt.toISOString(),
      startedAt: a.festivalStartedAt?.toISOString() ?? null,
      endedAt: a.festivalEndedAt?.toISOString() ?? null,
      submissions: scope.canFestivals ? a.totalSubmissions : null,
      selected: scope.canFestivals ? a.totalSelected : null,
      ticketsSold: canSeeTicketCounts ? a.totalTicketsSold : null,
      grossRevenue: scope.canFinance ? Math.round(gross * 100) / 100 : null,
      netRevenue: scope.canFinance ? Math.round(gross * (1 - LIFETIME_COMMISSION_RATE) * 100) / 100 : null,
      submissionRevenue: scope.canFinance ? Number(a.totalSubmissionRevenue ?? 0) : null,
      ticketRevenue: scope.canFinance ? Number(a.totalTicketRevenue ?? 0) : null,
      donationAmount: scope.canFinance ? Number(a.totalDonationAmount ?? 0) : null,
    };
  });

  const currentGross = currentSummary.totalSubmissionRevenue + currentSummary.totalTicketRevenue + currentSummary.totalDonationAmount;
  const current = {
    label: festival.name,
    startedAt: festival.eventStartDate?.toISOString() ?? null,
    endedAt: festival.eventEndDate?.toISOString() ?? null,
    submissions: scope.canFestivals ? currentSummary.totalSubmissions : null,
    selected: scope.canFestivals ? currentSummary.totalSelected : null,
    ticketsSold: canSeeTicketCounts ? currentSummary.totalTicketsSold : null,
    grossRevenue: scope.canFinance ? Math.round(currentGross * 100) / 100 : null,
    netRevenue: scope.canFinance ? Math.round(currentGross * (1 - LIFETIME_COMMISSION_RATE) * 100) / 100 : null,
  };

  const sumNum = (fn: (s: ArchiveOverviewRow) => number) => archives.reduce((acc, s) => acc + fn(s), 0);

  return {
    commissionRate: scope.canFinance ? LIFETIME_COMMISSION_RATE : null,
    pastEditions: seasons.length,
    seasons,
    current,
    currentTimeline,
    // Aggregate (archived editions + current) — consumed by the compact
    // Lifetime tiles in OverviewStats / OrgMyFestivalsPanel.
    totalSubmissions: scope.canFestivals ? sumNum((s) => s.totalSubmissions) + currentSummary.totalSubmissions : null,
    totalTicketOrders: canSeeTicketCounts ? sumNum((s) => s.totalTicketOrders) + currentSummary.totalTicketOrders : null,
    totalTicketsSold: canSeeTicketCounts ? sumNum((s) => s.totalTicketsSold) + currentSummary.totalTicketsSold : null,
    totalTicketRevenue: scope.canFinance ? Math.round((sumNum((s) => Number(s.totalTicketRevenue ?? 0)) + currentSummary.totalTicketRevenue) * 100) / 100 : null,
    totalSubmissionRevenue: scope.canFinance ? Math.round((sumNum((s) => Number(s.totalSubmissionRevenue ?? 0)) + currentSummary.totalSubmissionRevenue) * 100) / 100 : null,
    totalDonationAmount: scope.canFinance ? Math.round((sumNum((s) => Number(s.totalDonationAmount ?? 0)) + currentSummary.totalDonationAmount) * 100) / 100 : null,
  };
}

export async function GET() {
  const { organizerId, permissions, isOwner, error } = await requireOrganizerAccess("festivals", "none");
  if (error) return error;

  const data = await buildOverview(organizerId, permissions, isOwner);
  return NextResponse.json({ data }, { headers: PRIVATE_HEADERS });
}
