import { NextResponse } from "next/server";
import { verifyCashfreeWebhookSignature } from "@/lib/cashfree";
import { verifyAndFulfillIntent } from "@/lib/server/gateway-intent-fulfiller";
import { prisma } from "@/lib/auth";
import { logActivity } from "@/lib/activity-log";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const timestamp = request.headers.get("x-webhook-timestamp");
  const signature = request.headers.get("x-webhook-signature");

  // Fail closed when webhook secret or HMAC signature is missing/invalid.
  if (!verifyCashfreeWebhookSignature(rawBody, timestamp, signature)) {
    return NextResponse.json({ error: { code: "INVALID_SIGNATURE", message: "Invalid Cashfree webhook signature." } }, { status: 400 });
  }

  let payload: {
    type?: string;
    data?: {
      order?: { order_id?: string; order_tags?: Record<string, string> };
      refund?: { cf_refund_id?: string | number; refund_status?: string; status_description?: string };
    };
  };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid JSON body." } }, { status: 400 });
  }

  if (payload.type === "PAYMENT_SUCCESS_WEBHOOK") {
    const orderId = payload.data?.order?.order_id;
    const intentId = orderId?.startsWith("boz_") ? orderId : payload.data?.order?.order_tags?.bozIntentId;
    if (intentId) {
      await verifyAndFulfillIntent(intentId, { orderId }).catch((err) => {
        console.error("[cashfree-webhook] fulfill failed:", err);
      });
    }
  } else if (payload.type === "REFUND_STATUS_WEBHOOK") {
    const refund = payload.data?.refund;
    const cfRefundId = refund?.cf_refund_id != null ? String(refund.cf_refund_id) : null;
    const status = String(refund?.refund_status ?? "").toUpperCase();
    if (cfRefundId && (status === "SUCCESS" || status === "CANCELLED" || status === "ONHOLD")) {
      const reqRow = await prisma.refundRequest.findFirst({ where: { gatewayRefundId: cfRefundId } }).catch(() => null);
      if (reqRow && (reqRow.status === "processing" || reqRow.status === "failed")) {
        await prisma.refundRequest.update({
          where: { id: reqRow.id },
          data: {
            status: status === "SUCCESS" ? "approved" : "failed",
            failureReason: status === "SUCCESS" ? null : refund?.status_description || "Cashfree reported this refund as failed.",
          },
        }).catch(() => {});
        await logActivity(prisma, {
          action: "refund.gateway_webhook",
          actor: { id: null, role: "system", name: "Cashfree Webhook" },
          entityType: "RefundRequest",
          entityId: reqRow.id,
          summary: `Cashfree webhook updated refund ${cfRefundId} status to ${status}.`,
          metadata: { gateway: "cashfree", cfRefundId, status },
        }).catch(() => {});
      }
    }
  }

  return NextResponse.json({ received: true });
}
