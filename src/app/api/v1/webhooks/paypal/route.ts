import { NextResponse } from "next/server";
import { verifyPayPalWebhookSignature } from "@/lib/paypal";
import { reconcileGatewayRefundEvent } from "@/lib/server/refund-webhook-reconcile";

// Configure this exact URL as a webhook in the PayPal dashboard (Apps &
// Credentials → your app → Webhooks), subscribed to at least "Payment
// capture refunded", with PAYPAL_WEBHOOK_ID set to the id shown there.
// Until that's done, verifyPayPalWebhookSignature always returns false and
// every call here is a safe no-op.
//
// Always acks 200 — PayPal retries on any non-2xx, and nothing here is
// fixed by a retry (an invalid signature or unrecognized event stays that
// way). Failures are logged server-side instead.
export async function POST(request: Request) {
  const rawBody = await request.text();
  const verified = await verifyPayPalWebhookSignature(
    {
      authAlgo: request.headers.get("paypal-auth-algo"),
      certUrl: request.headers.get("paypal-cert-url"),
      transmissionId: request.headers.get("paypal-transmission-id"),
      transmissionSig: request.headers.get("paypal-transmission-sig"),
      transmissionTime: request.headers.get("paypal-transmission-time"),
    },
    rawBody,
  );

  if (!verified) {
    console.error("[webhooks/paypal] Rejected: signature missing/invalid, or PAYPAL_WEBHOOK_ID isn't configured.");
    return NextResponse.json({ received: true });
  }

  let body: { event_type?: string; resource?: { id?: string; amount?: { value?: string }; status?: string; links?: { rel?: string; href?: string }[] } };
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ received: true });
  }

  if (body.event_type !== "PAYMENT.CAPTURE.REFUNDED") {
    // Not an outcome we act on.
    return NextResponse.json({ received: true });
  }

  const resource = body.resource;
  // The refund resource links back to the capture it belongs to via a "up"
  // rel — there's no separate captureId field on the refund itself.
  const upLink = resource?.links?.find((l) => l.rel === "up")?.href;
  const captureId = upLink ? upLink.split("/").filter(Boolean).pop() : null;
  if (!resource?.id || !captureId) {
    return NextResponse.json({ received: true });
  }

  try {
    await reconcileGatewayRefundEvent({
      gateway: "paypal",
      gatewayRefundId: resource.id,
      paymentReference: captureId,
      succeeded: resource.status === "COMPLETED",
      amount: resource.amount?.value ? Number(resource.amount.value) : null,
    });
  } catch (err) {
    console.error("[webhooks/paypal] Reconciliation failed:", err);
  }

  return NextResponse.json({ received: true });
}
