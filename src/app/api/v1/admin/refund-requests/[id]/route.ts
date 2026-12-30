import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { createNotification } from "@/lib/notifications";
import { issueGatewayRefund, claimRefundRequest } from "@/lib/server/refund-gateway";
import { sendTicketRefundConfirmationEmail, sendSubmissionRefundConfirmationEmail, sendTicketCancellationDeclinedEmail } from "@/lib/server/refund-confirmation";
import { decideDonation } from "@/lib/server/refund-decisions";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { headers } from "next/headers";
import { formatMoney, parseCurrencyCode } from "@/lib/currency";
import { getExchangeRate } from "@/lib/server/geo-currency";

const patchSchema = z.object({
  decision: z.enum(["approve", "reject"]),
  // 0 is valid — e.g. approving an unprotected withdrawal where the
  // configured cutoff is 0% means there's genuinely nothing to refund, but
  // the request still needs to resolve as approved.
  approvedAmount: z.number().min(0).optional(),
  note: z.string().optional(),
});

// Finalizes a ticket cancellation that the organizer already approved
// (RefundRequest.status "pending_admin") — the only stage that actually
// moves money, either via a real gateway refund or a wallet credit. See
// docs/refund-system-plan.md §5.1.
export async function decideTicketOrder(
  refundRequest: { id: string; entityId: string; gateway: string | null; requestedById: string | null; requestedAmount: unknown },
  decision: "approve" | "reject",
  approvedAmount: number | undefined,
  note: string | undefined,
  adminId: string,
) {
  const order = await prisma.ticketOrder.findUnique({ where: { id: refundRequest.entityId } });
  if (!order) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "The underlying ticket order no longer exists." } }, { status: 404 });
  }

  if (decision === "reject") {
    await prisma.$transaction([
      prisma.ticketOrder.update({
        where: { id: order.id },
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
        data: { status: "rejected_by_admin", adminDecisionAt: new Date(), adminDecisionById: adminId, adminNote: note ?? null },
      }),
    ]);
    sendTicketCancellationDeclinedEmail({ orderId: order.id, by: "admin", note })
      .catch((err) => console.error("Failed to send cancellation-declined email:", err));
    return NextResponse.json({ data: { id: refundRequest.id, status: "rejected_by_admin" } });
  }

  // quantity/total/discountAmount always hold the ORIGINAL purchase — never
  // shrunk by a refund (see the schema comment on TicketOrder.refundedQuantity).
  // "Active" (not-yet-refunded) state is derived from refundedQuantity instead.
  const activeQuantityBefore = order.quantity - order.refundedQuantity;

  // An admin-initiated refund with no buyer cancellation request behind it
  // (cancellationRequestedQty null) refunds the entire STILL-ACTIVE portion
  // of the order, not just one ticket — falling back to 1 here would
  // silently under-refund every such case.
  const refundQty = Math.min(order.cancellationRequestedQty ?? activeQuantityBefore, activeQuantityBefore);
  const unitPrice = Number(order.unitPrice);
  const remaining = activeQuantityBefore - refundQty;
  const gateway = refundRequest.gateway;

  const amount = approvedAmount ?? Number(refundRequest.requestedAmount);
  // refundAmount is nullable (never refunded yet) — a null + x Prisma
  // `increment` would silently stay null, so the cumulative total is
  // computed in JS instead of using the `increment` operator.
  const cumulativeRefundAmount = Math.round((Number(order.refundAmount ?? 0) + amount) * 100) / 100;
  // The admin can adjust the refund down (e.g. to apply a cancellation fee)
  // but never above what the buyer actually paid for the tickets being
  // refunded — never the pure face value, or it overstates what the gateway
  // actually captured whenever a coupon was applied (order.unitPrice/total
  // are always pre-discount face value — see TicketOrder.discountAmount's
  // schema comment).
  const netUnitPrice = order.quantity > 0 ? (Number(order.total) - Number(order.discountAmount)) / order.quantity : 0;
  const maxRefundable = Math.round(netUnitPrice * refundQty * 100) / 100;
  if (amount > maxRefundable) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: `Approved amount can't exceed the ticket amount (${formatMoney(maxRefundable, order.currency)}).`,
        },
      },
      { status: 400 },
    );
  }

  // The organizer's own earnings on the refunded portion of this order —
  // clawed back from their wallet below regardless of how much (30%/100%)
  // actually goes back to the buyer, since the sale itself is being undone.
  // Prorated by refunded quantity so a partial-quantity refund only claws
  // back that share, not the whole order's organizerNet. organizerWalletDebt
  // is USD-denominated (see settleOrganizerDebtFromRevenue), but
  // order.organizerNet is in the order's own currency, so the same
  // conversion applied there is needed here too.
  const orderCurrency = parseCurrencyCode(order.currency);
  const organizerNetOrderCurrency = Math.round((Number(order.organizerNet) * (refundQty / order.quantity)) * 100) / 100;
  const clawbackUsdRate = orderCurrency === "USD" ? 1 : await getExchangeRate(orderCurrency, "USD");
  if (!clawbackUsdRate || !Number.isFinite(clawbackUsdRate) || clawbackUsdRate <= 0) {
    return NextResponse.json(
      { error: { code: "RATE_UNAVAILABLE", message: `Could not confirm the ${orderCurrency} to USD exchange rate. Please retry before issuing this refund.` } },
      { status: 503 },
    );
  }
  const organizerNetClawback = Math.round(organizerNetOrderCurrency * clawbackUsdRate * 100) / 100;
  const festival = await prisma.festival.findUnique({ where: { id: order.festivalId }, select: { organizerId: true, name: true } });

  // A 0% non-protected cutoff can genuinely mean there's nothing to refund —
  // approve/finalize the cancellation without ever touching the gateway
  // (which would reject a $0 refund as an invalid amount anyway).
  let gatewayRefundId: string | null = null;
  if (amount === 0) {
    // nothing to move
  } else if (gateway === "razorpay" || gateway === "paypal") {
    try {
      const result = await issueGatewayRefund({
        gateway,
        razorpayPaymentId: order.razorpayPaymentId,
        paypalCaptureId: order.paypalCaptureId,
        amount,
        currency: order.currency,
        idempotencyKey: refundRequest.id,
      });
      gatewayRefundId = result.gatewayRefundId;
    } catch (err) {
      const message = err instanceof Error ? err.message : "The refund could not be processed.";
      await prisma.refundRequest.update({
        where: { id: refundRequest.id },
        data: { status: "failed", failureReason: message, adminDecisionAt: new Date(), adminDecisionById: adminId, approvedAmount: amount },
      });
      return NextResponse.json({ error: { code: "GATEWAY_ERROR", message } }, { status: 500 });
    }
  } else if (gateway === "wallet") {
    if (!refundRequest.requestedById) {
      const message = "This wallet refund has no requester to credit.";
      await prisma.refundRequest.update({
        where: { id: refundRequest.id },
        data: { status: "failed", failureReason: message, adminDecisionAt: new Date(), adminDecisionById: adminId, approvedAmount: amount },
      });
      return NextResponse.json({ error: { code: "MISSING_REQUESTER", message } }, { status: 409 });
    }
  } else {
    return NextResponse.json({ error: { code: "UNKNOWN_GATEWAY", message: "This order has no recognized payment gateway to refund through." } }, { status: 409 });
  }

  await prisma.$transaction(async (tx) => {
    const userIdsToLock = [...new Set([
      ...(amount > 0 && gateway === "wallet" && refundRequest.requestedById ? [refundRequest.requestedById] : []),
      ...(organizerNetClawback > 0 && festival ? [festival.organizerId] : []),
    ])].sort();
    for (const lockUserId of userIdsToLock) {
      await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${lockUserId} FOR UPDATE`;
    }

    await tx.ticketOrder.update({
      where: { id: order.id },
      data: {
        refundedQuantity: { increment: refundQty },
        status: remaining === 0 ? "Refunded" : "Partially Refunded",
        checkedInCount: Math.min(order.checkedInCount, remaining),
        cancelledAt: new Date(),
        refundMethod: order.cancellationRefundMethod,
        refundAmount: cumulativeRefundAmount,
        cancellationStatus: null,
        cancellationRequestedQty: null,
        cancellationRequestedAt: null,
        cancellationRefundMethod: null,
        cancellationEstimatedRefund: null,
      },
    });

    if (amount > 0 && gateway === "wallet" && refundRequest.requestedById) {
      await tx.user.update({
        where: { id: refundRequest.requestedById },
        data: { creatorWalletDebt: { decrement: Math.round(amount * 100) / 100 } },
      });
    }

    // The sale is being undone, so the organizer's earnings on it are
    // clawed back regardless of what the buyer actually gets back (30%
    // unprotected / 100% protected) — the un-refunded difference simply
    // isn't disbursed to anyone, the same way BoxOfficeZone's platform fee
    // already isn't a separate ledger entity.
    if (organizerNetClawback > 0 && festival) {
      const updatedOrg = await tx.user.update({
        where: { id: festival.organizerId },
        data: { organizerWalletDebt: { increment: Math.round(organizerNetClawback * 100) / 100 } },
        select: { organizerWalletDebt: true },
      });
      const newBalance = Math.round(Number(updatedOrg.organizerWalletDebt) * 100) / 100;
      await tx.walletAdjustment.create({
        data: {
          userId: festival.organizerId,
          role: "organizer",
          delta: organizerNetClawback,
          reason: `Ticket refund clawback — ${refundQty} × "${order.bookingRef}"`,
          balanceAfter: newBalance,
          adminId,
        },
      });
    }

    await tx.refundRequest.update({
      where: { id: refundRequest.id },
      data: {
        status: "refunded",
        adminDecisionAt: new Date(),
        adminDecisionById: adminId,
        adminNote: note ?? null,
        approvedAmount: amount,
        gatewayRefundId,
        gatewayRefundedAmount: amount,
        refundedAt: new Date(),
      },
    });
  });

  try {
    await sendTicketRefundConfirmationEmail({
      // netUnitPrice, not the raw face-value unitPrice — so the email's
      // "full amount" comparison reflects what was actually paid/captured,
      // not the pre-discount price (see TicketOrder.discountAmount).
      order: { ...order, unitPrice: netUnitPrice },
      cancelledQty: refundQty,
      remainingQty: remaining,
      refundAmount: amount,
      refundMethod: order.cancellationRefundMethod,
      kind: "cancellation",
    });
  } catch (emailErr) {
    console.error("Failed to send refund confirmation email:", emailErr);
  }

  if (festival) {
    const clawbackNote = organizerNetClawback > 0 ? ` Your wallet was debited ${formatMoney(organizerNetClawback, "USD")} for the reversed earnings.` : "";
    await createNotification(prisma, {
      userId: festival.organizerId,
      source: "System",
      title: "Refund Completed",
      body: `${order.buyerName}'s cancellation for ${festival.name} was approved and refunded (${formatMoney(amount, order.currency)}).${clawbackNote}`,
      audience: "organizer",
    });
  }

  return NextResponse.json({ data: { id: refundRequest.id, status: "refunded", refundAmount: amount } });
}

// Resolves a submission withdrawal request, from either the creator or the
// organizer (RefundRequest.requestedByRole) — this is the only code path
// allowed to set Submission.submissionStatus = "Withdrawn" once the
// organizer-side direct PATCH stops accepting it (see
// organizer/submissions/[id]/route.ts). See docs/refund-system-plan.md §5.2.
async function decideSubmission(
  refundRequest: { id: string; entityId: string; gateway: string | null; requestedById: string | null; requestedByRole: string; requestedAmount: unknown; reason: string | null },
  decision: "approve" | "reject",
  approvedAmount: number | undefined,
  note: string | undefined,
  adminId: string,
) {
  const submission = await prisma.submission.findUnique({
    where: { id: refundRequest.entityId },
    include: { creator: { select: { name: true, email: true } }, festival: { select: { name: true } }, project: { select: { title: true } } },
  });
  if (!submission) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "The underlying submission no longer exists." } }, { status: 404 });
  }
  const trackingLabel = submission.trackingCode ?? String(submission.trackingNumber);
  const requesterIsOrganizer = refundRequest.requestedByRole === "organizer";

  if (decision === "reject") {
    await prisma.refundRequest.update({
      where: { id: refundRequest.id },
      data: { status: "rejected_by_admin", adminDecisionAt: new Date(), adminDecisionById: adminId, adminNote: note ?? null },
    });
    const requesterId = requesterIsOrganizer ? submission.organizerId : submission.creatorId;
    await createNotification(prisma, {
      userId: requesterId,
      source: "System",
      title: "Withdrawal Request Rejected",
      body: `Your withdrawal request for submission ${trackingLabel} was rejected by admin${note ? `: "${note}"` : "."}`,
      audience: requesterIsOrganizer ? "organizer" : "creator",
    });
    return NextResponse.json({ data: { id: refundRequest.id, status: "rejected_by_admin" } });
  }

  const amount = approvedAmount ?? Number(refundRequest.requestedAmount);
  const gateway = refundRequest.gateway;

  // Never let an admin-adjusted amount exceed what the creator actually paid
  // for this submission — see the equivalent guard in decideTicketOrder.
  const maxRefundable = Number(submission.totalPaid);
  if (amount > maxRefundable) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: `Approved amount can't exceed the amount paid (${formatMoney(maxRefundable, submission.currency)}).`,
        },
      },
      { status: 400 },
    );
  }

  let gatewayRefundId: string | null = null;
  if (amount === 0) {
    // nothing to move — e.g. an unprotected withdrawal with a 0% cutoff
  } else if (gateway === "razorpay" || gateway === "paypal") {
    try {
      const result = await issueGatewayRefund({
        gateway,
        razorpayPaymentId: submission.razorpayPaymentId,
        paypalCaptureId: submission.paypalCaptureId,
        amount,
        currency: submission.currency,
        idempotencyKey: refundRequest.id,
      });
      gatewayRefundId = result.gatewayRefundId;
    } catch (err) {
      const message = err instanceof Error ? err.message : "The refund could not be processed.";
      await prisma.refundRequest.update({
        where: { id: refundRequest.id },
        data: { status: "failed", failureReason: message, adminDecisionAt: new Date(), adminDecisionById: adminId, approvedAmount: amount },
      });
      return NextResponse.json({ error: { code: "GATEWAY_ERROR", message } }, { status: 500 });
    }
  } else if (gateway === "wallet") {
    if (!refundRequest.requestedById) {
      const message = "This wallet refund has no requester to credit.";
      await prisma.refundRequest.update({
        where: { id: refundRequest.id },
        data: { status: "failed", failureReason: message, adminDecisionAt: new Date(), adminDecisionById: adminId, approvedAmount: amount },
      });
      return NextResponse.json({ error: { code: "MISSING_REQUESTER", message } }, { status: 409 });
    }
  } else {
    return NextResponse.json({ error: { code: "UNKNOWN_GATEWAY", message: "This submission has no recognized payment gateway to refund through." } }, { status: 409 });
  }

  await prisma.$transaction(async (tx) => {
    // Outcome depends on who asked:
    //  - creator pulled their own entry      → Withdrawn    / Undecided
    //  - organizer removed it with a refund  → Disqualified / Undecided
    // Either way the entry has no result any more, and organizer/judge
    // routes block further status edits on both.
    await tx.submission.update({
      where: { id: submission.id },
      data: { submissionStatus: requesterIsOrganizer ? "Disqualified" : "Withdrawn", selectionStatus: "Undecided" },
    });

    // Close out any still-pending download request rather than leaving a
    // stale row the organizer could still act on (see §7's Download
    // Approvals queue cleanup).
    await tx.downloadRequest.updateMany({
      where: { submissionId: submission.id, status: "Pending" },
      data: { status: "Denied", respondedAt: new Date() },
    });

    if (amount > 0 && gateway === "wallet" && refundRequest.requestedById) {
      await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${refundRequest.requestedById} FOR UPDATE`;
      await tx.user.update({
        where: { id: refundRequest.requestedById },
        data: { creatorWalletDebt: { decrement: Math.round(amount * 100) / 100 } },
      });
    }

    await tx.refundRequest.update({
      where: { id: refundRequest.id },
      data: {
        status: "refunded",
        adminDecisionAt: new Date(),
        adminDecisionById: adminId,
        adminNote: note ?? null,
        approvedAmount: amount,
        gatewayRefundId,
        gatewayRefundedAmount: amount,
        refundedAt: new Date(),
      },
    });
  });

  try {
    await sendSubmissionRefundConfirmationEmail({
      creatorEmail: submission.creator.email,
      creatorName: submission.creator.name,
      festivalName: submission.festival.name,
      projectTitle: submission.project.title,
      trackingLabel,
      refundAmount: amount,
      fullAmount: Number(submission.totalPaid),
      currency: submission.currency,
      refundMethod: gateway,
    });
  } catch (emailErr) {
    console.error("Failed to send submission refund confirmation email:", emailErr);
  }

  // Both sides need to hear the final outcome, whichever one filed the
  // request — the organizer's own submissions list only reflects
  // submissionStatus once this lands, and the creator needs to know their
  // project is now locked on the organizer's side (see §7's access lock).
  const amountLabel = amount > 0 ? ` — ${formatMoney(amount, submission.currency)} refunded` : "";
  const outcome = requesterIsOrganizer ? "disqualified" : "withdrawn";
  const outcomeTitle = requesterIsOrganizer ? "Submission Disqualified & Refunded" : "Submission Withdrawn";
  await createNotification(prisma, {
    userId: submission.creatorId,
    source: "System",
    title: outcomeTitle,
    body: `Your submission ${trackingLabel} has been ${outcome}${amountLabel}${requesterIsOrganizer && refundRequest.reason ? ` (organizer's reason: "${refundRequest.reason}")` : ""}.`,
    audience: "creator",
  });
  await createNotification(prisma, {
    userId: submission.organizerId,
    source: "System",
    title: outcomeTitle,
    body: `Submission ${trackingLabel} was ${outcome}${amountLabel} and is now locked.`,
    audience: "organizer",
  });

  return NextResponse.json({ data: { id: refundRequest.id, status: "refunded", refundAmount: amount } });
}

// Marketing bookings have no "protection" cutoff concept — a cancellation
// is either approved for the full amount or rejected, so approvedAmount
// isn't honored here. A booking can be part-wallet, part-gateway (see
// MarketingBooking's own comment on walletAmount/gatewayAmount/paidVia) —
// both components are refunded: gatewayAmount through the real gateway,
// walletAmount straight back onto the buyer's wallet balance.
async function decideMarketingBooking(
  refundRequest: { id: string; entityId: string; requestedById: string | null },
  decision: "approve" | "reject",
  note: string | undefined,
  adminId: string,
) {
  const booking = await prisma.marketingBooking.findUnique({ where: { id: refundRequest.entityId } });
  if (!booking) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "The underlying booking no longer exists." } }, { status: 404 });
  }

  if (decision === "reject") {
    await prisma.refundRequest.update({
      where: { id: refundRequest.id },
      data: { status: "rejected_by_admin", adminDecisionAt: new Date(), adminDecisionById: adminId, adminNote: note ?? null },
    });
    await createNotification(prisma, {
      userId: booking.userId,
      source: "System",
      title: "Cancellation Request Rejected",
      body: `Your marketing booking cancellation request was rejected by admin${note ? `: "${note}"` : "."}`,
      audience: booking.role === "organizer" ? "organizer" : "creator",
    });
    return NextResponse.json({ data: { id: refundRequest.id, status: "rejected_by_admin" } });
  }

  const gatewayAmount = Number(booking.gatewayAmount);
  const walletAmount = Number(booking.walletAmount);
  const totalAmount = Math.round((gatewayAmount + walletAmount) * 100) / 100;

  let gatewayRefundId: string | null = null;
  if (gatewayAmount > 0 && (booking.paidVia === "razorpay" || booking.paidVia === "paypal")) {
    try {
      const result = await issueGatewayRefund({
        gateway: booking.paidVia,
        razorpayPaymentId: booking.razorpayPaymentId,
        paypalCaptureId: booking.paypalCaptureId,
        amount: gatewayAmount,
        currency: booking.currency,
        idempotencyKey: refundRequest.id,
      });
      gatewayRefundId = result.gatewayRefundId;
    } catch (err) {
      const message = err instanceof Error ? err.message : "The refund could not be processed.";
      await prisma.refundRequest.update({
        where: { id: refundRequest.id },
        data: { status: "failed", failureReason: message, adminDecisionAt: new Date(), adminDecisionById: adminId, approvedAmount: totalAmount },
      });
      return NextResponse.json({ error: { code: "GATEWAY_ERROR", message } }, { status: 500 });
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.marketingBooking.update({
      where: { id: booking.id },
      data: { status: "cancelled", refundedAt: new Date(), refundAmount: totalAmount },
    });

    if (walletAmount > 0) {
      const field = booking.role === "organizer" ? "organizerWalletDebt" : "creatorWalletDebt";
      await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${booking.userId} FOR UPDATE`;
      await tx.user.update({
        where: { id: booking.userId },
        data: { [field]: { decrement: Math.round(walletAmount * 100) / 100 } },
      });
    }

    await tx.refundRequest.update({
      where: { id: refundRequest.id },
      data: {
        status: "refunded",
        adminDecisionAt: new Date(),
        adminDecisionById: adminId,
        adminNote: note ?? null,
        approvedAmount: totalAmount,
        gatewayRefundId,
        gatewayRefundedAmount: totalAmount,
        refundedAt: new Date(),
      },
    });
  });

  await createNotification(prisma, {
    userId: booking.userId,
    source: "System",
    title: "Booking Cancelled & Refunded",
    body: `Your marketing booking was cancelled and ${formatMoney(totalAmount, booking.currency)} was refunded.`,
    audience: booking.role === "organizer" ? "organizer" : "creator",
  });

  return NextResponse.json({ data: { id: refundRequest.id, status: "refunded", refundAmount: totalAmount } });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireChannelPermission("refunds", "edit");
  if (error) return error;

  const { id } = await params;
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid request body." } }, { status: 400 });
  }

  const existing = await prisma.refundRequest.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Refund request not found." } }, { status: 404 });
  }
  // Checked before claiming below — an unsupported entity type must never
  // get claimed into "processing" with no decision handler able to resolve
  // it back out.
  if (
    existing.entityType !== "TicketOrder" &&
    existing.entityType !== "Submission" &&
    existing.entityType !== "MarketingBooking" &&
    existing.entityType !== "Donation"
  ) {
    return NextResponse.json(
      { error: { code: "NOT_IMPLEMENTED", message: `Refunds for ${existing.entityType} aren't available yet.` } },
      { status: 501 },
    );
  }

  // Atomic compare-and-swap (pending_admin/failed -> processing) — the only
  // thing standing between two concurrent decisions on the same id (a
  // double-click, or two admins) both reading "pending_admin" before either
  // writes back, and both going on to call the gateway for the same
  // underlying payment. See claimRefundRequest's own comment.
  const claimed = await claimRefundRequest(id);
  if (!claimed) {
    return NextResponse.json(
      { error: { code: "ALREADY_RESOLVED", message: "This request has already been reviewed, or is being processed right now." } },
      { status: 409 },
    );
  }
  const refundRequest = await prisma.refundRequest.findUniqueOrThrow({ where: { id } });

  let response: NextResponse;
  try {
    if (refundRequest.entityType === "TicketOrder") {
      response = await decideTicketOrder(refundRequest, parsed.data.decision, parsed.data.approvedAmount, parsed.data.note, session!.user.id);
    } else if (refundRequest.entityType === "Submission") {
      response = await decideSubmission(refundRequest, parsed.data.decision, parsed.data.approvedAmount, parsed.data.note, session!.user.id);
    } else if (refundRequest.entityType === "MarketingBooking") {
      response = await decideMarketingBooking(refundRequest, parsed.data.decision, parsed.data.note, session!.user.id);
    } else {
      response = await decideDonation(refundRequest, parsed.data.decision, parsed.data.approvedAmount, parsed.data.note, session!.user.id);
    }
  } catch (err) {
    // An unexpected throw (as opposed to a handled error response) would
    // otherwise leave this row stuck in "processing" forever, since
    // claimRefundRequest only ever claims from pending_admin/failed.
    await prisma.refundRequest.updateMany({ where: { id, status: "processing" }, data: { status: "pending_admin" } });
    throw err;
  }

  // A decision handler that returns an error response without itself
  // updating the RefundRequest (e.g. the underlying order/submission/
  // donation/booking no longer exists) would otherwise leave this row stuck
  // in "processing" too. No-op if the handler already moved it to
  // "failed"/"refunded"/"rejected_by_admin" itself.
  if (response.status >= 400) {
    await prisma.refundRequest.updateMany({ where: { id, status: "processing" }, data: { status: "pending_admin" } });
  }

  await logActivity(prisma, {
    action: `admin.refund_request_${parsed.data.decision}`,
    actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
    entityType: "RefundRequest",
    entityId: refundRequest.id,
    summary: `Admin ${parsed.data.decision === "approve" ? "approved" : "rejected"} a ${refundRequest.entityType} refund request${parsed.data.note ? ` — "${parsed.data.note}"` : ""}.`,
    request: requestMeta(await headers()),
  });

  return response;
}
