import { NextResponse } from "next/server";
import { verifyStripeWebhookSignature } from "@/lib/stripe";
import { verifyAndFulfillIntent } from "@/lib/server/gateway-intent-fulfiller";
import { prisma } from "@/lib/auth";
import { logActivity } from "@/lib/activity-log";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature");

  // Fail closed when STRIPE_WEBHOOK_SECRET is unset or signature fails.
  if (!verifyStripeWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: { code: "INVALID_SIGNATURE", message: "Invalid Stripe webhook signature." } }, { status: 400 });
  }

  let event: { type?: string; data?: { object?: Record<string, unknown> } };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid JSON body." } }, { status: 400 });
  }

  const obj = event.data?.object ?? {};

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const metadata = (obj.metadata ?? {}) as Record<string, string>;
    const intentId = metadata.bozIntentId || (typeof obj.client_reference_id === "string" ? obj.client_reference_id : "");
    const sessionId = typeof obj.id === "string" ? obj.id : undefined;
    if (intentId) {
      await verifyAndFulfillIntent(intentId, { sessionId }).catch((err) => {
        console.error("[stripe-webhook] fulfill failed:", err);
      });
    }
  } else if (event.type === "charge.refund.updated" || event.type === "refund.updated") {
    const refundId = typeof obj.id === "string" ? obj.id : null;
    const status = typeof obj.status === "string" ? obj.status : "";
    if (refundId && (status === "succeeded" || status === "failed" || status === "canceled")) {
      const reqRow = await prisma.refundRequest.findFirst({ where: { gatewayRefundId: refundId } }).catch(() => null);
      if (reqRow && (reqRow.status === "processing" || reqRow.status === "failed")) {
        await prisma.refundRequest.update({
          where: { id: reqRow.id },
          data: {
            status: status === "succeeded" ? "approved" : "failed",
            failureReason: status === "succeeded" ? null : "Stripe reported this refund as failed or canceled.",
          },
        }).catch(() => {});
        await logActivity(prisma, {
          action: "refund.gateway_webhook",
          actor: { id: null, role: "system", name: "Stripe Webhook" },
          entityType: "RefundRequest",
          entityId: reqRow.id,
          summary: `Stripe webhook updated refund ${refundId} status to ${status}.`,
          metadata: { gateway: "stripe", refundId, status },
        }).catch(() => {});
      }
    }
  }

  return NextResponse.json({ received: true });
}
