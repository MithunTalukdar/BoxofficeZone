import { prisma } from "@/lib/auth";

// Selection statuses that count as "selected" for a festival — mirrors
// SELECTED_STATUSES in src/app/api/v1/organizer/festivals/overview/route.ts.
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

export type FestivalOperationalSummary = {
  totalSubmissions: number;
  totalSelected: number;
  totalSubmissionRevenue: number;
  totalTicketOrders: number;
  totalTicketsSold: number;
  totalTicketRevenue: number;
  totalDonationCount: number;
  totalDonationAmount: number;
  totalJudges: number;
  totalReviews: number;
  totalFavorites: number;
  totalScreeningVideos: number;
};

// One source of truth for "how much has this festival done" — used both to
// snapshot an outgoing edition into FestivalArchive (festival-reset.ts) and
// to compute the *current* edition's live half of lifetime analytics
// (the /overview route). Confirmed (non-cancelled) ticket orders only count
// toward revenue/sold, matching how the overview route treats them.
export async function computeFestivalOperationalSummary(festivalId: string): Promise<FestivalOperationalSummary> {
  const [
    totalSubmissions,
    totalSelected,
    submissionRevenue,
    ticketOrders,
    donations,
    totalJudges,
    totalReviews,
    totalFavorites,
    totalScreeningVideos,
  ] = await Promise.all([
    prisma.submission.count({ where: { festivalId } }),
    prisma.submission.count({ where: { festivalId, selectionStatus: { in: SELECTED_STATUSES } } }),
    prisma.submission.aggregate({ where: { festivalId }, _sum: { totalPaid: true } }),
    prisma.ticketOrder.findMany({ where: { festivalId }, select: { quantity: true, refundedQuantity: true, total: true } }),
    prisma.donation.aggregate({ where: { festivalId }, _sum: { amount: true }, _count: true }),
    prisma.judge.count({ where: { festivalId } }),
    prisma.review.count({ where: { festivalId } }),
    prisma.creatorFavorite.count({ where: { festivalId } }),
    prisma.screeningPlaylistItem.count({ where: { playlist: { festivalId } } }),
  ]);

  // quantity/total are always the ORIGINAL purchase — never shrunk by a
  // refund (see the schema comment on TicketOrder.refundedQuantity) — so
  // what's still active/sold is derived per-order instead of wholesale
  // excluding any order that's had any refund at all.
  const activeOrders = ticketOrders.filter((o) => o.quantity - o.refundedQuantity > 0);

  return {
    totalSubmissions,
    totalSelected,
    totalSubmissionRevenue: Number(submissionRevenue._sum.totalPaid ?? 0),
    totalTicketOrders: activeOrders.length,
    totalTicketsSold: activeOrders.reduce((sum, o) => sum + (o.quantity - o.refundedQuantity), 0),
    totalTicketRevenue: activeOrders.reduce((sum, o) => sum + Number(o.total) * ((o.quantity - o.refundedQuantity) / o.quantity), 0),
    totalDonationCount: donations._count,
    totalDonationAmount: Number(donations._sum.amount ?? 0),
    totalJudges,
    totalReviews,
    totalFavorites,
    totalScreeningVideos,
  };
}
