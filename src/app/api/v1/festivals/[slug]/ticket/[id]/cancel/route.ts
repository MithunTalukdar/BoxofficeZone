import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { auth, prisma } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";
import { getCancellationEligibility, computeTicketRefund } from "@/lib/ticket-cancellation";
import { getRefundCutoffConfig } from "@/lib/server/protection-fee";
import { sendEmail } from "@/lib/email";
import { isNotificationCategoryEnabled, getNotificationEmail } from "@/lib/notification-preferences";
import { ticketCancellationRequestedEmail } from "@/lib/email-templates";
import { getSiteUrl } from "@/lib/site-url";
import { isRefundRequestConflict } from "@/lib/server/refund-gateway";
import { logRefundRequested, requestMeta } from "@/lib/activity-log";

const bodySchema = z.object({
  quantity: z.number().int().min(1),
  refundMethod: z.enum(["original", "wallet"]),
});

export async function POST(req: Request, { params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid request." } }, { status: 400 });
  }

  const festival = await prisma.festival.findFirst({
    where: { slug },
    select: { id: true, name: true, organizerId: true, eventStartDate: true },
  });
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Festival not found." } }, { status: 404 });
  }

  const order = await prisma.ticketOrder.findFirst({
    where: { id, festivalId: festival.id },
    include: { ticketType: { select: { name: true } } },
  });
  if (!order) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "We couldn't find that ticket." } }, { status: 404 });
  }

  // Only the wallet refund destination requires a signed-in account (to know
  // whose wallet to credit) — "original payment method" stays fully guest,
  // same as ticket checkout itself. The signed-in account must also be the
  // actual buyer (matched by email, the same identity link the rest of the
  // app uses to associate guest orders with a creator account — see
  // src/app/api/v1/creator/transactions/route.ts) so this public, unauthed
  // page can't be used to credit a stranger's wallet with someone else's
  // refund just by being logged in when they click the link.
  let requestedById: string | null = null;
  if (parsed.data.refundMethod === "wallet") {
    const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
    if (!session?.user || session.user.role !== "creator") {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Wallet refunds are only available to signed-in creator accounts." } },
        { status: 403 },
      );
    }
    if (session.user.email.toLowerCase() !== order.buyerEmail.toLowerCase()) {
      return NextResponse.json(
        {
          error: {
            code: "FORBIDDEN",
            message: "Wallet refunds can only be requested by the account that booked this ticket. Sign in with the email used at checkout, or choose Original Payment Method.",
          },
        },
        { status: 403 },
      );
    }
    requestedById = session.user.id;
  }

  if (order.source === "manual") {
    return NextResponse.json(
      { error: { code: "MANUAL_ENTRY", message: "This ticket was added by the organizer at the venue and can't be cancelled online — contact the organizer directly." } },
      { status: 409 },
    );
  }
  if (order.status !== "Confirmed") {
    return NextResponse.json({ error: { code: "ALREADY_PROCESSED", message: "This booking has already been cancelled or refunded." } }, { status: 409 });
  }
  if (order.checkedInCount > 0) {
    return NextResponse.json({ error: { code: "CHECKED_IN", message: "This booking can't be cancelled after check-in." } }, { status: 409 });
  }
  if (order.cancellationStatus === "Pending") {
    return NextResponse.json(
      { error: { code: "REQUEST_PENDING", message: "You already have a cancellation request pending organizer approval." } },
      { status: 409 },
    );
  }
  if (parsed.data.quantity > order.quantity) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: `You only have ${order.quantity} ticket(s) on this booking.` } },
      { status: 400 },
    );
  }

  const cutoffConfig = await getRefundCutoffConfig(prisma);
  const eligibility = getCancellationEligibility({
    ticketProtection: order.ticketProtection,
    createdAt: order.createdAt,
    eventStartDate: festival.eventStartDate,
    nonProtectedRate: cutoffConfig.ticketNonProtectedRefundPct / 100,
    nonProtectedWindowHours: cutoffConfig.ticketNonProtectedWindowHours,
    protectedWindowDaysBeforeEvent: cutoffConfig.ticketProtectedWindowDaysBeforeEvent,
  });
  if (!eligibility.eligible) {
    const deadlineStr = eligibility.deadline
      ? eligibility.deadline.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
      : null;
    return NextResponse.json(
      {
        error: {
          code: "WINDOW_EXPIRED",
          message: order.ticketProtection
            ? `The cancellation window closed${deadlineStr ? ` on ${deadlineStr}` : ""} (${cutoffConfig.ticketProtectedWindowDaysBeforeEvent} days before the event).`
            : `The ${cutoffConfig.ticketNonProtectedWindowHours}-hour cancellation window for this booking has passed.`,
        },
      },
      { status: 409 },
    );
  }

  // Net of any coupon discount — order.unitPrice/total are always the pure
  // pre-discount face value (see TicketOrder.discountAmount's schema
  // comment), so refunding off raw unitPrice would try to refund more than
  // the gateway actually captured whenever a coupon was applied.
  const netUnitPrice = order.quantity > 0 ? (Number(order.total) - Number(order.discountAmount)) / order.quantity : 0;
  const refundAmount = computeTicketRefund(netUnitPrice * parsed.data.quantity, {
    ticketProtection: order.ticketProtection,
    refundRate: eligibility.refundRate,
    processingFeeRate: cutoffConfig.ticketNonProtectedProcessingFeePct / 100,
  }).refund;
  const refundMethodLabel = parsed.data.refundMethod === "wallet" ? "Wallet" : "Original Payment Method";

  let updated;
  try {
    updated = await prisma.$transaction(async (tx) => {
      const row = await tx.ticketOrder.update({
        where: { id: order.id },
        data: {
          cancellationStatus: "Pending",
          cancellationRequestedQty: parsed.data.quantity,
          cancellationRequestedAt: new Date(),
          cancellationRefundMethod: refundMethodLabel,
          cancellationEstimatedRefund: refundAmount,
        },
      });

      // Drives the two-stage organizer → admin approval workflow (see
      // docs/refund-system-plan.md). TicketOrder's own cancellation* fields
      // above stay the buyer-facing "still pending" signal throughout both
      // stages — this row is what the organizer and admin actually act on.
      await tx.refundRequest.create({
        data: {
          entityType: "TicketOrder",
          entityId: order.id,
          requestedById,
          requestedByRole: "buyer",
          requestedAmount: refundAmount,
          currency: order.currency,
          gateway: parsed.data.refundMethod === "wallet" ? "wallet" : order.paidVia,
          status: "pending_organizer",
          organizerId: festival.organizerId,
        },
      });
      await logRefundRequested(tx, {
        actor: { id: requestedById, role: "user", name: order.buyerName, email: order.buyerEmail },
        entityType: "TicketOrder",
        entityId: order.id,
        amount: refundAmount,
        currency: order.currency,
        gateway: parsed.data.refundMethod === "wallet" ? "wallet" : order.paidVia,
        request: requestMeta(await headers()),
      });

      await createNotification(tx, {
        userId: festival.organizerId,
        source: "System",
        title: "New Cancellation Request",
        // No amount mentioned — the final refund figure is admin's call once
        // reviewed, not something to promise the organizer up front.
        body: `${order.buyerName} requested to cancel ${parsed.data.quantity} of ${order.quantity} "${order.ticketType.name}" ticket(s) for ${festival.name} — booking ${order.bookingRef}. ${order.ticketProtection ? "This booking has Ticket Protection." : "This booking has no Ticket Protection, so a cancellation fee applies."} Review it in your organizer dashboard.`,
        audience: "organizer",
        category: "ticket_sales",
      });

      return row;
    });
  } catch (err) {
    // The cancellationStatus === "Pending" check above is racy (TOCTOU). The
    // partial unique index on refund_request is the real guard, and rolls
    // back the ticketOrder update above with it since both are in one
    // transaction.
    if (isRefundRequestConflict(err)) {
      return NextResponse.json(
        { error: { code: "REQUEST_PENDING", message: "You already have a cancellation request pending organizer approval." } },
        { status: 409 },
      );
    }
    throw err;
  }

  try {
    const organizer = await prisma.user.findUnique({ where: { id: festival.organizerId }, select: { name: true, email: true } });
    // Honours the organizer's "Ticket Sales & Orders" toggle and notification address.
    if (organizer && (await isNotificationCategoryEnabled(prisma, festival.organizerId, "organizer", "ticket_sales"))) {
      await sendEmail({
        to: (await getNotificationEmail(prisma, festival.organizerId, "organizer")) ?? organizer.email,
        subject: `New Cancellation Request — ${festival.name} (${order.bookingRef})`,
        html: ticketCancellationRequestedEmail({
          organizerName: organizer.name,
          buyerName: order.buyerName,
          festivalName: festival.name,
          ticketTypeName: order.ticketType.name,
          quantity: parsed.data.quantity,
          totalQuantity: order.quantity,
          bookingRef: order.bookingRef,
          ticketProtection: order.ticketProtection,
          reviewUrl: `${getSiteUrl()}/organizer-dashboard?section=manage-attendees`,
        }),
      });
    }
  } catch (emailErr) {
    console.error("Failed to send cancellation-requested email to organizer:", emailErr);
  }

  return NextResponse.json({
    data: {
      status: updated.cancellationStatus,
      quantity: updated.cancellationRequestedQty,
      requestedAt: updated.cancellationRequestedAt!.toISOString(),
      refundMethod: updated.cancellationRefundMethod,
      estimatedRefund: Number(updated.cancellationEstimatedRefund),
    },
  });
}
