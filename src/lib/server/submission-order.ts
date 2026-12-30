import { prisma } from "@/lib/auth";
import { capturePayPalOrder, PayPalError } from "@/lib/paypal";
import { assertRazorpayPayment, confirmRazorpayCapture } from "@/lib/razorpay";
import { NextResponse } from "next/server";

export async function submissionOrder(creatorId: string, gateway: "paypal" | "razorpay", orderId: string) {
  if (!orderId) return null;
  const order = await prisma.submissionPaymentBatch.findFirst({
    where: { creatorId, gateway, orderId },
    select: { id: true, expectedTotal: true, currency: true, upgradeTier: true, upgradeClaimed: true },
  });
  if (!order?.expectedTotal || !order.expectedTotal.isPositive()) return null;
  return { ...order, total: Number(order.expectedTotal), orderId };
}

type Order = NonNullable<Awaited<ReturnType<typeof submissionOrder>>>;

export function orderRejected() {
  return NextResponse.json({
    error: { code: "PAYMENT_NOT_APPLICABLE", message: "This order could not be confirmed. Check your order history before retrying." },
  }, { status: 402 });
}

export async function confirmSubmissionPayPal(order: Order) {
  const captured = await capturePayPalOrder(order.orderId);
  if (captured.currency !== order.currency || Math.round(captured.amount * 100) !== Math.round(order.total * 100)) {
    throw new PayPalError("Payment does not match this submission order.", 402);
  }
  return captured;
}

export async function confirmSubmissionRazorpay(order: Order, paymentId: string, signature: string) {
  assertRazorpayPayment({ orderId: order.orderId, paymentId, signature });
  await confirmRazorpayCapture(order.orderId, paymentId, order.total, order.currency);
}
