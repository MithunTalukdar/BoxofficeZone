// Backs the Analytics & Reports "Revenue & Expenses" tab's expenses half —
// refunds (real data) and payouts (a known gap, surfaced honestly rather
// than fabricated).
//
// Refunds: TicketOrder.refundAmount covers audience-side ticket refunds,
// bucketed under "Festivals" since they're tied to a festival's event.
// MembershipSubscription.refundAmount covers creator/organizer membership
// cancellations, split by MembershipSubscription.role.
//
// Payouts: there is no Payout ledger anywhere in the schema.
// OrganizerTransaction is self-reported organizer bookkeeping (not an
// authoritative platform record) and WalletAdjustment only tracks debt
// corrections, not money actually paid out. Rather than inventing a number,
// this report returns `tracked: false` for payouts so the UI can say so.

import { prisma } from "@/lib/auth";
import type { AnalyticsQuery } from "./shared";

export async function getExpenseAnalytics(q: AnalyticsQuery) {
  const [ticketRefunds, membershipRefundsByRole] = await Promise.all([
    prisma.ticketOrder.aggregate({
      where: { createdAt: { gte: q.from, lte: q.to }, status: "Refunded", ...(q.festivalId ? { festivalId: q.festivalId } : {}) },
      _count: true,
      _sum: { refundAmount: true },
    }),
    prisma.membershipSubscription.groupBy({
      by: ["role"],
      where: { cancelledAt: { gte: q.from, lte: q.to }, refundAmount: { not: null } },
      _count: true,
      _sum: { refundAmount: true },
    }),
  ]);

  const creatorRefunds = membershipRefundsByRole.find(r => r.role === "creator");
  const organizerRefunds = membershipRefundsByRole.find(r => r.role === "organizer");

  const festivalRefundAmount = Number(ticketRefunds._sum.refundAmount ?? 0) + Number(organizerRefunds?._sum.refundAmount ?? 0);
  const creatorRefundAmount = Number(creatorRefunds?._sum.refundAmount ?? 0);

  return {
    refunds: {
      festivals: { amount: festivalRefundAmount, count: ticketRefunds._count + (organizerRefunds?._count ?? 0) },
      creators: { amount: creatorRefundAmount, count: creatorRefunds?._count ?? 0 },
      total: festivalRefundAmount + creatorRefundAmount,
    },
    payouts: { tracked: false as const, note: "No payout ledger exists yet — organizer/creator payouts aren't recorded as platform transactions." },
    other: { tracked: false as const, amount: 0 },
    totalExpenses: festivalRefundAmount + creatorRefundAmount,
  };
}

export type ExpenseAnalytics = Awaited<ReturnType<typeof getExpenseAnalytics>>;
