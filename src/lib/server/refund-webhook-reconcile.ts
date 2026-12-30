// Reconciles a gateway's own async word about a refund against our records
// — the one gap plain synchronous refund calls can't cover: if our call to
// Razorpay/PayPal genuinely succeeded at the gateway but the response back
// to us was lost (timeout, connection reset), issueGatewayRefund throws and
// the RefundRequest is left "failed" with no gatewayRefundId, even though
// the buyer's money really did go back. Without this, that mismatch is
// invisible until a buyer complains.
//
// Deliberately conservative: this only ever corrects RefundRequest
// bookkeeping (status/gatewayRefundId/failureReason) and leaves the
// underlying entity (ticket/submission/donation/booking/subscription) and
// any money-moving side effects (organizer clawback, wallet debits,
// confirmation emails) untouched. An admin finishes reconciling by hitting
// "Retry Refund" on the Finance → Refunds panel — claimRefundRequest lets
// that claim a "failed" row, and issueGatewayRefund reuses the same
// idempotency key, so the retry safely returns the already-processed
// refund instead of charging again.
import { prisma } from "@/lib/auth";
import { logActivity } from "@/lib/activity-log";

type PaymentField = "razorpayPaymentId" | "paypalCaptureId";

const ENTITY_PAYMENT_LOOKUPS: { entityType: string; findMany: (field: PaymentField, value: string) => Promise<{ id: string }[]> }[] = [
  { entityType: "TicketOrder", findMany: (field, value) => prisma.ticketOrder.findMany({ where: { [field]: value }, select: { id: true } }) },
  { entityType: "Submission", findMany: (field, value) => prisma.submission.findMany({ where: { [field]: value }, select: { id: true } }) },
  { entityType: "Donation", findMany: (field, value) => prisma.donation.findMany({ where: { [field]: value }, select: { id: true } }) },
  { entityType: "MarketingBooking", findMany: (field, value) => prisma.marketingBooking.findMany({ where: { [field]: value }, select: { id: true } }) },
  { entityType: "MembershipSubscription", findMany: (field, value) => prisma.membershipSubscription.findMany({ where: { [field]: value }, select: { id: true } }) },
];

// A single payment reference can legitimately back more than one row (e.g.
// a multi-ticket-type cart shares one razorpayPaymentId across several
// TicketOrder rows), so this returns every "failed" RefundRequest tied to
// that payment across every entity table, not just the first match.
async function findFailedRefundRequestsByPaymentReference(field: PaymentField, value: string) {
  const matches = await Promise.all(ENTITY_PAYMENT_LOOKUPS.map(async (lookup) => ({ entityType: lookup.entityType, rows: await lookup.findMany(field, value) })));
  const entityRefs = matches.flatMap((m) => m.rows.map((row) => ({ entityType: m.entityType, entityId: row.id })));
  if (entityRefs.length === 0) return [];
  return prisma.refundRequest.findMany({
    where: { status: "failed", OR: entityRefs.map((ref) => ({ entityType: ref.entityType, entityId: ref.entityId })) },
  });
}

export type GatewayRefundEvent = {
  gateway: "razorpay" | "paypal";
  gatewayRefundId: string;
  // The original payment/capture id the refund was issued against —
  // razorpayPaymentId for Razorpay, paypalCaptureId for PayPal.
  paymentReference: string;
  // True once the gateway considers the refund done (Razorpay: "processed";
  // PayPal: COMPLETED). False for a reported failure.
  succeeded: boolean;
  // The refunded amount, when the event carries one — used only to
  // disambiguate when a payment reference matches more than one failed
  // RefundRequest (see the multi-ticket-type case above).
  amount: number | null;
  failureReason?: string | null;
};

async function logWebhook(refundRequestId: string, event: GatewayRefundEvent, outcome: string, entityType: string) {
  await logActivity(prisma, {
    action: "refund.gateway_webhook",
    actor: { id: null, role: "system" },
    entityType: "RefundRequest",
    entityId: refundRequestId,
    summary: `${event.gateway} webhook (refund ${event.gatewayRefundId}) ${outcome}.`,
    metadata: { gateway: event.gateway, gatewayRefundId: event.gatewayRefundId, paymentReference: event.paymentReference, succeeded: event.succeeded, amount: event.amount, refundedEntityType: entityType },
  }).catch((err) => console.error("Failed to log refund.gateway_webhook:", err));
}

export async function reconcileGatewayRefundEvent(event: GatewayRefundEvent): Promise<{ matched: boolean; action: "confirmed" | "flagged_for_review" | "ambiguous" | "none" }> {
  // Fast path — we already recorded this exact gateway-side refund. Correct
  // a stuck "processing" row if one is somehow still in that state;
  // otherwise (already "refunded"/"failed") this is just a duplicate
  // delivery of an event we've already handled.
  const byRefundId = await prisma.refundRequest.findFirst({ where: { gatewayRefundId: event.gatewayRefundId } });
  if (byRefundId) {
    if (byRefundId.status === "processing") {
      await prisma.refundRequest.update({
        where: { id: byRefundId.id },
        data: event.succeeded
          ? { status: "refunded", refundedAt: new Date() }
          : { status: "failed", failureReason: event.failureReason ?? "The gateway reported this refund failed." },
      });
      await logWebhook(byRefundId.id, event, event.succeeded ? "marked the stuck refund as refunded" : "marked the refund as failed", byRefundId.entityType);
    }
    return { matched: true, action: "confirmed" };
  }

  // Only the "our call errored but the gateway actually succeeded" case
  // needs the reverse lookup below — a genuine gateway-side failure that we
  // already recorded as "failed" ourselves needs no correction.
  if (!event.succeeded) return { matched: false, action: "none" };

  const paymentField: PaymentField = event.gateway === "razorpay" ? "razorpayPaymentId" : "paypalCaptureId";
  const candidates = await findFailedRefundRequestsByPaymentReference(paymentField, event.paymentReference);
  if (candidates.length === 0) return { matched: false, action: "none" };

  const target =
    candidates.length === 1
      ? candidates[0]
      : candidates.find((c) => event.amount != null && Math.abs(Number(c.requestedAmount) - event.amount) < 0.01);

  if (!target) {
    // More than one failed request against the same payment reference, and
    // the amount didn't uniquely pick one out — don't guess which row this
    // refund belongs to. Leave a trace in each candidate's failureReason so
    // an admin investigates rather than silently dropping the event.
    await prisma.refundRequest.updateMany({
      where: { id: { in: candidates.map((c) => c.id) } },
      data: {
        failureReason: `Gateway webhook reported refund ${event.gatewayRefundId} succeeded for this payment, but it couldn't be matched to a single failed request automatically (${candidates.length} candidates) — check which one this belongs to before retrying.`,
      },
    });
    await logWebhook(candidates[0].id, event, `succeeded but matched ${candidates.length} failed requests — needs manual review`, candidates[0].entityType);
    return { matched: false, action: "ambiguous" };
  }

  await prisma.refundRequest.update({
    where: { id: target.id },
    data: {
      failureReason: `The gateway confirmed via webhook that this refund actually succeeded (id ${event.gatewayRefundId}) despite our own call reporting an error. Click "Retry Refund" to finish reconciling — it safely reuses the same refund instead of charging again.`,
    },
  });
  await logWebhook(target.id, event, "confirmed a refund our own call reported as failed — flagged for retry", target.entityType);
  return { matched: true, action: "flagged_for_review" };
}
