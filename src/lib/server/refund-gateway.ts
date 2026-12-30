import { prisma } from "@/lib/auth";
import { refundRazorpayPayment } from "@/lib/razorpay";
import { refundPayPalCapture } from "@/lib/paypal";

// Atomic compare-and-swap every admin-decision route must win before calling
// the gateway. Without this, two concurrent decisions on the same id (a
// double-click, or two admins) both read status "pending_admin" before
// either writes back, and both go on to call the gateway for the same
// underlying payment. Claiming from "failed" too lets a request whose
// gateway call previously errored be retried — safe because
// issueGatewayRefund always passes a stable idempotency key derived from
// this row's id, so replaying it can't create a second real refund even if
// the earlier attempt actually went through despite looking like it failed.
export async function claimRefundRequest(id: string): Promise<boolean> {
  const result = await prisma.refundRequest.updateMany({
    where: { id, status: { in: ["pending_admin", "failed"] } },
    data: { status: "processing" },
  });
  return result.count === 1;
}

// The partial unique index on refund_request(entityType, entityId) (see
// prisma/migrations/20260909120000_refund_request_race_guards) rejects a
// second in-flight request for the same underlying entity — this recognizes
// that specific conflict so creation routes can turn it into a clean 409
// instead of a raw 500.
export function isRefundRequestConflict(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { code?: string }).code === "P2002";
}

// Single dispatcher every admin-approval route calls to actually move money
// back — branches on gateway, calls the matching gateway function, or (for
// "wallet") skips the gateway entirely and tells the caller to create a
// WalletAdjustment credit instead. Centralizing this means every entity
// type's admin-approval route has identical, trivial refund-calling code.
//
// Throws RazorpayError/PayPalError on failure — the caller is responsible
// for catching that and setting RefundRequest.status = "failed" +
// failureReason rather than leaving the request stuck in "processing".
export async function issueGatewayRefund(params: {
  gateway: "razorpay" | "paypal" | "wallet";
  razorpayPaymentId?: string | null;
  paypalCaptureId?: string | null;
  amount: number;
  currency: string;
  // Stable per underlying refund attempt (the RefundRequest's own id) — sent
  // to the gateway so a retried call (network timeout, retry-from-"failed")
  // is recognized as the same refund instead of processing a duplicate one.
  idempotencyKey: string;
}): Promise<{ gatewayRefundId: string | null; refundedAmount: number }> {
  const { gateway, amount, currency, idempotencyKey } = params;

  if (gateway === "wallet") {
    // No gateway call — the caller creates a WalletAdjustment credit for
    // this amount instead.
    return { gatewayRefundId: null, refundedAmount: amount };
  }

  if (gateway === "razorpay") {
    if (!params.razorpayPaymentId) {
      throw new Error("Missing Razorpay payment id for a razorpay refund.");
    }
    const result = await refundRazorpayPayment(params.razorpayPaymentId, amount, idempotencyKey);
    return { gatewayRefundId: result.id, refundedAmount: amount };
  }

  if (gateway === "paypal") {
    if (!params.paypalCaptureId) {
      throw new Error("Missing PayPal capture id for a paypal refund.");
    }
    const result = await refundPayPalCapture(params.paypalCaptureId, amount, currency, idempotencyKey);
    return { gatewayRefundId: result.id, refundedAmount: amount };
  }

  throw new Error(`Unknown refund gateway: ${gateway}`);
}
