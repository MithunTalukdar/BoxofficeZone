import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";
import { sendTicketRefundConfirmationEmail, sendTicketCancellationDeclinedEmail } from "@/lib/server/refund-confirmation";
import { getRefundCutoffConfig } from "@/lib/server/protection-fee";
import { getCancellationEligibility, computeTicketRefund } from "@/lib/ticket-cancellation";
import { isRefundRequestConflict } from "@/lib/server/refund-gateway";
import { logRefundRequested, logActivity, requestMeta } from "@/lib/activity-log";
import { headers } from "next/headers";

const patchSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("checkin"), checkedInCount: z.number().int().min(0) }),
  z.object({ action: z.literal("archive") }),
  z.object({ action: z.literal("restore") }),
  z.object({ action: z.literal("refund"), type: z.enum(["full", "partial"]), quantity: z.number().int().min(1).optional() }),
  z.object({ action: z.literal("approve_cancellation") }),
  z.object({ action: z.literal("reject_cancellation") }),
  z.object({
    action: z.literal("edit"),
    buyerName: z.string().min(1).optional(),
    buyerEmail: z.string().email().optional(),
    buyerPhone: z.string().optional(),
    quantity: z.number().int().min(1).optional(),
    paymentMethod: z.enum(["Cash", "Online", "Free"]).optional(),
    amount: z.number().min(0).optional(),
    customAnswers: z
      .object({
        address: z.string().optional(),
        gender: z.string().optional(),
        dateOfBirth: z.string().optional(),
        custom: z.record(z.string(), z.string()).optional(),
      })
      .nullable()
      .optional(),
  }),
]);

async function findOwnedOrder(organizerId: string, id: string) {
  const festival = await getOrganizerFestival(organizerId);
  if (!festival) return null;
  const order = await prisma.ticketOrder.findUnique({ where: { id } });
  if (!order || order.festivalId !== festival.id) return null;
  return order;
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, organizerId, error } = await requireOrganizerAccess("attendees", "manage");
  if (error) return error;

  const { id } = await params;
  const order = await findOwnedOrder(organizerId!, id);
  if (!order) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Order not found." } }, { status: 404 });
  }

  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const emailInvalid = parsed.error.issues.some((i) => i.path[0] === "buyerEmail");
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: emailInvalid ? "That doesn't look like a valid email address." : "Invalid request body." } },
      { status: 400 },
    );
  }
  const b = parsed.data;

  if (b.action === "checkin") {
    const activeQuantity = order.quantity - order.refundedQuantity;
    const checkedInCount = Math.min(b.checkedInCount, activeQuantity);
    const updated = await prisma.ticketOrder.update({ where: { id }, data: { checkedInCount } });
    return NextResponse.json({ data: { id: updated.id, checkedInCount: updated.checkedInCount } });
  }

  if (b.action === "archive" || b.action === "restore") {
    const updated = await prisma.ticketOrder.update({
      where: { id },
      data: { archivedAt: b.action === "archive" ? new Date() : null },
      select: { id: true, archivedAt: true },
    });
    return NextResponse.json({ data: { id: updated.id, archivedAt: updated.archivedAt?.toISOString() ?? null } });
  }

  if (b.action === "edit") {
    const data: {
      buyerName?: string;
      buyerEmail?: string;
      buyerPhone?: string | null;
      customAnswers?: Prisma.InputJsonValue | typeof Prisma.JsonNull;
      organizerNet?: number;
      quantity?: number;
      unitPrice?: number;
      total?: number;
      paymentMethod?: string;
      checkedInCount?: number;
    } = {};
    if (b.buyerName !== undefined) data.buyerName = b.buyerName;
    if (b.buyerEmail !== undefined) data.buyerEmail = b.buyerEmail;
    if (b.buyerPhone !== undefined) data.buyerPhone = b.buyerPhone || null;
    // Omitted entirely = leave existing answers untouched (the "add it later"
    // path — organizer never opened the optional section this edit).
    if (b.customAnswers !== undefined) data.customAnswers = b.customAnswers ?? Prisma.JsonNull;

    return prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM ticket_type WHERE id = ${order.ticketTypeId} FOR UPDATE`;
      await tx.$queryRaw`SELECT id FROM ticket_order WHERE id = ${id} FOR UPDATE`;
      const current = await tx.ticketOrder.findUnique({ where: { id } });
      if (!current || current.source !== "manual" || current.refundedQuantity || current.payoutId) {
        return NextResponse.json({ error: { code: "ORDER_LOCKED", message: "Only unrefunded Box Office entries can be edited." } }, { status: 409 });
      }
      if (b.quantity !== undefined || b.paymentMethod !== undefined || b.amount !== undefined) {
        const quantity = Math.max(b.quantity ?? current.quantity, current.checkedInCount);
        const paymentMethod = b.paymentMethod ?? current.paymentMethod;
        const ticketType = await tx.ticketType.findUniqueOrThrow({ where: { id: current.ticketTypeId } });
        if (quantity > current.quantity) {
          const occupied = await tx.ticketOrder.aggregate({
            where: { ticketTypeId: current.ticketTypeId, status: { not: "Refunded" }, id: { not: id } },
            _sum: { quantity: true, refundedQuantity: true },
          });
          const held = await tx.ticketHold.aggregate({
            where: { ticketTypeId: current.ticketTypeId, expiresAt: { gt: new Date() } }, _sum: { quantity: true },
          });
          const remaining = ticketType.quantity - (occupied._sum.quantity ?? 0)
            + (occupied._sum.refundedQuantity ?? 0) - (held._sum.quantity ?? 0);
          if (ticketType.archived || quantity > remaining)
            return NextResponse.json({ error: { code: "SOLD_OUT", message: "Not enough tickets remaining." } }, { status: 409 });
        }
        const total = paymentMethod === "Free" ? 0 : Math.round((b.amount ?? Number(ticketType.price) * quantity) * 100) / 100;
        data.quantity = quantity;
        data.unitPrice = Math.round((total / quantity) * 100) / 100;
        data.total = total;
        data.organizerNet = total;
        if (b.paymentMethod !== undefined) data.paymentMethod = b.paymentMethod;
      }
      const updated = await tx.ticketOrder.update({ where: { id }, data });
      return NextResponse.json({ data: { id: updated.id } });
    });
  }

  if (b.action === "approve_cancellation" || b.action === "reject_cancellation") {
    if (order.cancellationStatus !== "Pending") {
      return NextResponse.json(
        { error: { code: "NO_PENDING_REQUEST", message: "This order has no pending cancellation request." } },
        { status: 409 },
      );
    }
    const refundRequest = await prisma.refundRequest.findFirst({
      where: { entityType: "TicketOrder", entityId: order.id, status: "pending_organizer" },
    });
    if (!refundRequest) {
      return NextResponse.json(
        { error: { code: "NO_PENDING_REQUEST", message: "This request has already been reviewed." } },
        { status: 409 },
      );
    }

    if (b.action === "reject_cancellation") {
      await prisma.$transaction([
        prisma.ticketOrder.update({
          where: { id },
          data: {
            cancellationStatus: "Rejected",
            cancellationRequestedQty: null,
            cancellationRequestedAt: null,
            cancellationRefundMethod: null,
            cancellationEstimatedRefund: null,
          },
        }),
        prisma.refundRequest.update({
          where: { id: refundRequest.id },
          data: { status: "rejected_by_organizer", organizerDecisionAt: new Date(), organizerDecisionById: session!.user.id },
        }),
      ]);
      await logActivity(prisma, {
        action: "refund.organizer_reject",
        actor: { id: session!.user.id, role: "organizer", name: session!.user.name, email: session!.user.email },
        entityType: "TicketOrder",
        entityId: order.id,
        summary: `${session!.user.name} rejected a cancellation request for booking ${order.bookingRef}.`,
        metadata: { refundRequestId: refundRequest.id, bookingRef: order.bookingRef },
        request: requestMeta(await headers()),
      }).catch((err) => console.error("Failed to log refund.organizer_reject:", err));
      sendTicketCancellationDeclinedEmail({ orderId: order.id, by: "organizer" })
        .catch((err) => console.error("Failed to send cancellation-declined email:", err));
      return NextResponse.json({ data: { id: order.id, cancellationStatus: "Rejected" } });
    }

    // Approving here only forwards the request to the admin — it no longer
    // finalizes the refund or calls a payment gateway itself (see
    // docs/refund-system-plan.md's two-stage ticket flow). TicketOrder's own
    // cancellationStatus stays "Pending" throughout; the admin's decision
    // (src/app/api/v1/admin/refund-requests/[id]/route.ts) is what actually
    // moves money and finalizes the order.
    await prisma.refundRequest.update({
      where: { id: refundRequest.id },
      data: { status: "pending_admin", organizerDecisionAt: new Date(), organizerDecisionById: session!.user.id },
    });
    await logActivity(prisma, {
      action: "refund.organizer_approve",
      actor: { id: session!.user.id, role: "organizer", name: session!.user.name, email: session!.user.email },
      entityType: "TicketOrder",
      entityId: order.id,
      summary: `${session!.user.name} approved a cancellation request for booking ${order.bookingRef} and forwarded it to admin.`,
      metadata: { refundRequestId: refundRequest.id, bookingRef: order.bookingRef },
      request: requestMeta(await headers()),
    }).catch((err) => console.error("Failed to log refund.organizer_approve:", err));
    return NextResponse.json({ data: { id: order.id, refundRequestStatus: "pending_admin" } });
  }

  if (order.cancellationStatus === "Pending") {
    return NextResponse.json(
      { error: { code: "REQUEST_PENDING", message: "This order has a pending cancellation request — approve or reject it instead." } },
      { status: 409 },
    );
  }

  // quantity/total/discountAmount always hold the ORIGINAL purchase — never
  // shrunk by a refund (see the schema comment on TicketOrder.refundedQuantity).
  // "Active" (not-yet-refunded) state is derived from refundedQuantity instead.
  const activeQuantityBefore = order.quantity - order.refundedQuantity;
  const refundQty = b.type === "full" ? activeQuantityBefore : Math.min(b.quantity ?? 1, activeQuantityBefore);
  const remaining = activeQuantityBefore - refundQty;
  const unitPrice = Number(order.unitPrice);
  // Net of any coupon discount — order.unitPrice/total are always the pure
  // pre-discount face value (see TicketOrder.discountAmount's schema
  // comment), so recording refundAmount off raw unitPrice would overstate
  // what the buyer actually paid whenever a coupon was applied.
  const netUnitPrice = order.quantity > 0 ? (Number(order.total) - Number(order.discountAmount)) / order.quantity : 0;
  const cutoffConfig = await getRefundCutoffConfig(prisma);
  const refundRate = order.ticketProtection ? 1 : cutoffConfig.ticketNonProtectedRefundPct / 100;
  const refundAmount = computeTicketRefund(netUnitPrice * refundQty, {
    ticketProtection: order.ticketProtection,
    refundRate,
    processingFeeRate: cutoffConfig.ticketNonProtectedProcessingFeePct / 100,
  }).refund;

  // Only a "manual" order (Box Office / Add Attendee — never actually paid
  // through a real gateway) can be refunded directly by the organizer with
  // no admin gate; that's what this whole action was designed for. A real
  // ("checkout") order was actually charged through Razorpay/PayPal, so
  // marking it Refunded here without ever calling the gateway would falsely
  // record money as returned when nothing was — same as any other ticket
  // cancellation, it must go through admin (who actually calls the gateway
  // in decideTicketOrder), not be finalized directly by the organizer.
  if (order.source !== "manual") {
    const festival = await prisma.festival.findUnique({ where: { id: order.festivalId }, select: { eventStartDate: true, organizerId: true } });
    const eligibility = getCancellationEligibility({
      ticketProtection: order.ticketProtection,
      createdAt: order.createdAt,
      eventStartDate: festival?.eventStartDate ?? null,
      nonProtectedRate: cutoffConfig.ticketNonProtectedRefundPct / 100,
      nonProtectedWindowHours: cutoffConfig.ticketNonProtectedWindowHours,
      protectedWindowDaysBeforeEvent: cutoffConfig.ticketProtectedWindowDaysBeforeEvent,
      now: new Date(),
    });
    const requestedAmount = eligibility.eligible ? refundAmount : 0;
    const refundMethodLabel = "Original Payment Method";

    try {
      await prisma.$transaction(async (tx) => {
        await tx.ticketOrder.update({
          where: { id },
          data: {
            cancellationStatus: "Pending",
            cancellationRequestedQty: refundQty,
            cancellationRequestedAt: new Date(),
            cancellationRefundMethod: refundMethodLabel,
            cancellationEstimatedRefund: requestedAmount,
          },
        });
        // Organizer-initiated — skips the pending_organizer stage entirely
        // (there's no one else to approve it; the organizer requesting it IS
        // the approval) and goes straight to admin, same as an
        // organizer-approved buyer request lands.
        await tx.refundRequest.create({
          data: {
            entityType: "TicketOrder",
            entityId: order.id,
            requestedById: session!.user.id,
            requestedByRole: "organizer",
            requestedAmount,
            currency: order.currency,
            gateway: order.paidVia,
            status: "pending_admin",
            organizerId: festival?.organizerId ?? organizerId!,
            organizerDecisionAt: new Date(),
            organizerDecisionById: session!.user.id,
          },
        });
        await logRefundRequested(tx, {
          actor: { id: session!.user.id, role: "organizer", name: session!.user.name, email: session!.user.email },
          entityType: "TicketOrder",
          entityId: order.id,
          amount: requestedAmount,
          currency: order.currency,
          gateway: order.paidVia,
          request: requestMeta(await headers()),
        });
      });
    } catch (err) {
      // The cancellationStatus === "Pending" check above is racy (TOCTOU).
      // The partial unique index on refund_request is the real guard, and
      // rolls back the ticketOrder update above with it since both are in
      // one transaction.
      if (isRefundRequestConflict(err)) {
        return NextResponse.json(
          { error: { code: "REQUEST_PENDING", message: "This order already has a refund request in flight." } },
          { status: 409 },
        );
      }
      throw err;
    }

    return NextResponse.json({ data: { id: order.id, cancellationStatus: "Pending", refundRequestStatus: "pending_admin" } });
  }

  const refundMethod = "Marked by Organizer";
  // refundAmount is nullable (never refunded yet) — a null + x Prisma
  // `increment` would silently stay null, so the cumulative total is
  // computed in JS instead of using the `increment` operator.
  const cumulativeRefundAmount = Math.round((Number(order.refundAmount ?? 0) + refundAmount) * 100) / 100;
  const updated = await prisma.ticketOrder.update({
    where: { id },
    data: {
      refundedQuantity: { increment: refundQty },
      status: remaining === 0 ? "Refunded" : "Partially Refunded",
      checkedInCount: Math.min(order.checkedInCount, remaining),
      cancelledAt: new Date(),
      refundMethod,
      refundAmount: cumulativeRefundAmount,
    },
  });

  await logActivity(prisma, {
    action: "ticket.manual_refund",
    actor: { id: session!.user.id, role: "organizer", name: session!.user.name, email: session!.user.email },
    entityType: "TicketOrder",
    entityId: order.id,
    summary: `${session!.user.name} marked ${refundQty} ticket(s) refunded on booking ${order.bookingRef} (${order.currency} ${refundAmount.toFixed(2)}).`,
    metadata: { bookingRef: order.bookingRef, refundQty, refundAmount, cumulativeRefundAmount, status: updated.status },
    request: requestMeta(await headers()),
  }).catch((err) => console.error("Failed to log ticket.manual_refund:", err));

  try {
    await sendTicketRefundConfirmationEmail({
      // netUnitPrice, not the raw face-value unitPrice — so the email's
      // "full amount" comparison reflects what was actually paid/captured,
      // not the pre-discount price (see TicketOrder.discountAmount).
      order: { ...order, unitPrice: netUnitPrice },
      cancelledQty: refundQty,
      remainingQty: remaining,
      refundAmount,
      refundMethod,
    });
  } catch (emailErr) {
    console.error("Failed to send refund confirmation email:", emailErr);
  }

  return NextResponse.json({ data: { id: updated.id, status: updated.status, quantity: updated.quantity, refundAmount } });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("attendees", "manage");
  if (error) return error;

  const { id } = await params;
  const order = await findOwnedOrder(organizerId!, id);
  if (!order) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Order not found." } }, { status: 404 });
  }

  const removed = await prisma.ticketOrder.deleteMany({
    where: { id, festivalId: order.festivalId, source: "manual", refundedQuantity: 0, payoutId: null },
  });
  if (!removed.count)
    return NextResponse.json({ error: { code: "ORDER_LOCKED", message: "Use Archive to hide this order without removing its history." } }, { status: 409 });
  return NextResponse.json({ data: { id } });
}
