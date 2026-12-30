// Backs the Analytics & Reports "Refunds & Approvals" tab's refund half —
// refund history, pending refund requests, and a refund-rate analysis.
// TicketOrder has no distinct "refundedAt" column, so refund-trend
// bucketing uses `cancelledAt` (the timestamp set when a ticket order is
// cancelled/refunded) rather than `createdAt`.
//
// Pending requests and history are read straight off the unified
// RefundRequest table (not per-entity tables) so every entity type — Ticket,
// Submission, Marketing Booking, Donation, Membership — shows up here the
// same way it already does on the Finance → Refunds panel, instead of only
// the two types this tab originally special-cased.

import { prisma } from "@/lib/auth";
import type { AnalyticsQuery } from "./shared";
import { describeEntity } from "@/lib/server/refund-entity";

const ENTITY_LABELS: Record<string, string> = {
  TicketOrder: "Ticket refund",
  Submission: "Submission withdrawal",
  MarketingBooking: "Marketing booking cancellation",
  Donation: "Donation refund",
  MembershipSubscription: "Membership cancellation",
};

type RefundRequestRow = {
  id: string;
  entityType: string;
  entityId: string;
  gateway: string | null;
};

async function describeRefundRequest(r: RefundRequestRow) {
  const entity = await describeEntity(r.entityType, r.entityId);
  return {
    id: r.id,
    entityType: r.entityType,
    label: ENTITY_LABELS[r.entityType] ?? r.entityType,
    party: entity?.requesterName ?? "Unknown",
    context: entity ? [entity.festivalName, entity.summary].filter(Boolean).join(" — ") || null : null,
    festivalId: entity?.festivalId ?? null,
    method: r.gateway,
  };
}

export async function getRefundAnalytics(q: AnalyticsQuery) {
  const festivalFilter = q.festivalId ? { festivalId: q.festivalId } : {};

  const [ticketRefunded, ticketTotalOrders, pendingRequestRows, refundedRequestRows] = await Promise.all([
    prisma.ticketOrder.aggregate({
      where: { cancelledAt: { gte: q.from, lte: q.to }, status: "Refunded", ...festivalFilter },
      _count: true,
      _sum: { refundAmount: true },
    }),
    prisma.ticketOrder.count({ where: { createdAt: { gte: q.from, lte: q.to }, ...festivalFilter } }),
    prisma.refundRequest.findMany({
      where: { status: { in: ["pending_organizer", "pending_admin"] } },
      orderBy: { createdAt: "asc" },
      take: 50,
    }),
    prisma.refundRequest.findMany({
      where: { status: "refunded", refundedAt: { gte: q.from, lte: q.to } },
      orderBy: { refundedAt: "desc" },
      take: 50,
    }),
  ]);

  const refundRate = ticketTotalOrders > 0 ? (ticketRefunded._count / ticketTotalOrders) * 100 : 0;

  const [describedPending, describedHistory] = await Promise.all([
    Promise.all(
      pendingRequestRows.map(async (r) => ({
        ...(await describeRefundRequest(r)),
        requestedAt: r.createdAt.toISOString(),
        estimatedRefund: Number(r.requestedAmount),
      })),
    ),
    Promise.all(
      refundedRequestRows.map(async (r) => ({
        ...(await describeRefundRequest(r)),
        amount: Number(r.approvedAmount ?? r.requestedAmount),
        date: r.refundedAt?.toISOString() ?? null,
      })),
    ),
  ]);

  // RefundRequest is polymorphic with no festivalId column of its own — the
  // same post-describe filter the GET list route (admin/refund-requests)
  // already applies, rather than pushing this into the query itself.
  const pendingRequests = q.festivalId ? describedPending.filter((r) => r.festivalId === q.festivalId) : describedPending;
  const history = (q.festivalId ? describedHistory.filter((r) => r.festivalId === q.festivalId) : describedHistory)
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))
    .slice(0, 50);

  return {
    summary: {
      refundedOrders: ticketRefunded._count,
      refundedAmount: Number(ticketRefunded._sum.refundAmount ?? 0),
      totalOrders: ticketTotalOrders,
      refundRate,
    },
    pendingRequests,
    history,
  };
}

export type RefundAnalytics = Awaited<ReturnType<typeof getRefundAnalytics>>;
