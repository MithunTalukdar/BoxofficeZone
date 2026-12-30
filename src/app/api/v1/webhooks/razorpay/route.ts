import { NextResponse } from "next/server";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay";
import { reconcileGatewayRefundEvent } from "@/lib/server/refund-webhook-reconcile";

// Configure this exact URL as a webhook endpoint in the Razorpay dashboard
// (Settings → Webhooks), subscribed to at least "refund.processed" and
// "refund.failed", with RAZORPAY_WEBHOOK_SECRET set to the secret shown
// there. Until that's done, verifyRazorpayWebhookSignature always returns
// false and every call here is a safe no-op.
//
// Always acks 200 — Razorpay retries aggressively on any non-2xx, and
// nothing here is fixed by a retry (an invalid signature or unrecognized
// event stays that way). Failures are logged server-side instead.
export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    console.error("[webhooks/razorpay] Rejected: signature missing/invalid, or RAZORPAY_WEBHOOK_SECRET isn't configured.");
    return NextResponse.json({ received: true });
  }

  let body: { event?: string; payload?: { refund?: { entity?: { id?: string; amount?: number; payment_id?: string; status?: string } } } };
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ received: true });
  }

  const refund = body.payload?.refund?.entity;
  if (!refund?.id || !refund.payment_id) {
    return NextResponse.json({ received: true });
  }

  const succeeded = body.event === "refund.processed" || refund.status === "processed";
  const failed = body.event === "refund.failed" || refund.status === "failed";
  if (!succeeded && !failed) {
    // Not an outcome we act on (e.g. refund.created, refund.speed_changed).
    return NextResponse.json({ received: true });
  }

  try {
    await reconcileGatewayRefundEvent({
      gateway: "razorpay",
      gatewayRefundId: refund.id,
      paymentReference: refund.payment_id,
      succeeded,
      // Razorpay amounts are always the smallest currency unit (paise for
      // INR, cents for USD) — see toSubunits in src/lib/razorpay.ts.
      amount: typeof refund.amount === "number" ? refund.amount / 100 : null,
      failureReason: failed ? "The gateway reported this refund failed." : null,
    });
  } catch (err) {
    console.error("[webhooks/razorpay] Reconciliation failed:", err);
  }

  return NextResponse.json({ received: true });
}
