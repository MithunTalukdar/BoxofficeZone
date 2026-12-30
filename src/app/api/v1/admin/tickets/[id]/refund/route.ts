import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { getRefundCutoffConfig } from "@/lib/server/protection-fee";
import { getCancellationEligibility, computeTicketRefund } from "@/lib/ticket-cancellation";
import { decideTicketOrder } from "@/app/api/v1/admin/refund-requests/[id]/route";
import { isRefundRequestConflict } from "@/lib/server/refund-gateway";

const bodySchema = z.object({
  type: z.enum(["full", "partial"]),
  quantity: z.number().int().min(1).optional(),
  // Admin's chosen amount — defaults to the policy-computed (protection/
  // cutoff-based) amount for the requested quantity, net of any coupon
  // discount, but the admin can override it (still capped server-side by
  // decideTicketOrder against what was actually paid).
  amount: z.number().min(0).optional(),
  note: z.string().optional(),
});

// A direct, no-request-needed refund — for a real (non-manual, gateway-paid)
// ticket order an admin wants to refund immediately without waiting on a
// buyer's cancellation request. Builds the same RefundRequest row the normal
// two-stage flow would eventually produce and resolves it immediately
// through the exact same decideTicketOrder logic (gateway call, discount-net
// cap, organizer clawback, confirmation email) — see
// docs/refund-system-plan.md — so this is a shortcut to that flow's outcome,
// not a separate, divergent code path.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireChannelPermission("tickets", "edit");
  if (error) return error;

  const { id } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid request body." } }, { status: 400 });
  }
  const b = parsed.data;

  const order = await prisma.ticketOrder.findUnique({ where: { id } });
  if (!order) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Ticket order not found." } }, { status: 404 });
  }
  if (order.status === "Refunded") {
    return NextResponse.json({ error: { code: "ALREADY_REFUNDED", message: "This order is already fully refunded." } }, { status: 409 });
  }
  if (order.cancellationStatus === "Pending") {
    return NextResponse.json(
      { error: { code: "REQUEST_PENDING", message: "This order already has a pending cancellation request — review it from Refunds instead." } },
      { status: 409 },
    );
  }

  const festival = await prisma.festival.findUnique({ where: { id: order.festivalId }, select: { eventStartDate: true, organizerId: true } });
  // quantity/total/discountAmount are always the ORIGINAL purchase — never
  // shrunk by a prior refund (see the schema comment on
  // TicketOrder.refundedQuantity) — so "full" here means the still-active
  // remainder, not the original quantity.
  const activeQuantityBefore = order.quantity - order.refundedQuantity;
  const refundQty = b.type === "full" ? activeQuantityBefore : Math.min(b.quantity ?? 1, activeQuantityBefore);
  const netUnitPrice = order.quantity > 0 ? (Number(order.total) - Number(order.discountAmount)) / order.quantity : 0;

  const cutoffConfig = await getRefundCutoffConfig(prisma);
  const eligibility = getCancellationEligibility({
    ticketProtection: order.ticketProtection,
    createdAt: order.createdAt,
    eventStartDate: festival?.eventStartDate ?? null,
    nonProtectedRate: cutoffConfig.ticketNonProtectedRefundPct / 100,
    nonProtectedWindowHours: cutoffConfig.ticketNonProtectedWindowHours,
    protectedWindowDaysBeforeEvent: cutoffConfig.ticketProtectedWindowDaysBeforeEvent,
    now: new Date(),
  });
  const defaultAmount = computeTicketRefund(netUnitPrice * refundQty, {
    ticketProtection: order.ticketProtection,
    refundRate: eligibility.refundRate,
    processingFeeRate: cutoffConfig.ticketNonProtectedProcessingFeePct / 100,
  }).refund;

  // Real (non-manual) orders only — a "manual" (Box Office) order was never
  // actually charged through a gateway, so there's nothing for this direct
  // flow to call; the organizer's own direct-refund action already handles
  // those without any admin involvement.
  if (order.source === "manual" || !order.paidVia) {
    return NextResponse.json(
      { error: { code: "NOT_APPLICABLE", message: "This ticket was added manually (Box Office) — refund it from the organizer's dashboard instead." } },
      { status: 409 },
    );
  }

  let refundRequest;
  try {
    refundRequest = await prisma.$transaction(async (tx) => {
      await tx.ticketOrder.update({
        where: { id: order.id },
        data: {
          cancellationRequestedQty: refundQty,
          cancellationRequestedAt: new Date(),
          cancellationRefundMethod: "Original Payment Method",
        },
      });
      return tx.refundRequest.create({
        data: {
          entityType: "TicketOrder",
          entityId: order.id,
          requestedById: session!.user.id,
          requestedByRole: "admin",
          requestedAmount: b.amount ?? defaultAmount,
          currency: order.currency,
          gateway: order.paidVia,
          status: "pending_admin",
          organizerId: festival?.organizerId ?? null,
        },
      });
    });
  } catch (err) {
    // The cancellationStatus/status checks above are racy (TOCTOU) — e.g. a
    // double-click on this button, or a buyer's own cancellation request
    // landing at nearly the same moment. The partial unique index on
    // refund_request is the real guard, and rolls back the ticketOrder
    // update above with it since both are in one transaction.
    if (isRefundRequestConflict(err)) {
      return NextResponse.json(
        { error: { code: "REQUEST_PENDING", message: "This order already has a refund request in flight — review it from Refunds instead." } },
        { status: 409 },
      );
    }
    throw err;
  }

  const response = await decideTicketOrder(refundRequest, "approve", b.amount, b.note, session!.user.id);

  await logActivity(prisma, {
    action: "admin.ticket_refund",
    actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
    entityType: "TicketOrder",
    entityId: order.id,
    summary: `Admin refunded ${refundQty} ticket(s) on booking ${order.bookingRef} (${order.currency} ${(b.amount ?? defaultAmount).toFixed(2)})${b.note ? ` — "${b.note}"` : ""}${response.status >= 400 ? " [FAILED]" : ""}.`,
    metadata: { refundRequestId: refundRequest.id, bookingRef: order.bookingRef, refundQty, amount: b.amount ?? defaultAmount, httpStatus: response.status },
    request: requestMeta(await headers()),
  }).catch((err) => console.error("Failed to log admin.ticket_refund:", err));

  return response;
}
