import { NextResponse } from "next/server";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { z } from "zod";
import { submissionOrder, orderRejected, confirmSubmissionPayPal } from "@/lib/server/submission-order";
import { PayPalError } from "@/lib/paypal";

const bodySchema = z.object({ orderId: z.string().min(1) });

// Captures the PayPal order exactly once, before any of the (possibly
// several, one per cart item x category) POST /api/v1/submissions calls —
// same shape as submissions/razorpay/verify, which similarly verifies once
// and lets the client reuse the one payment reference across every request
// in the batch.
export async function POST(request: Request) {
  const { creatorId, isTeamMember, error } = await requireCreatorAccess("submissions", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid request body." } }, { status: 400 });
  }

  const order = await submissionOrder(creatorId!, "paypal", parsed.data.orderId);
  if (!order || (isTeamMember && order.upgradeTier)) return orderRejected();
  try {
    const captured = await confirmSubmissionPayPal(order);
    return NextResponse.json({ data: { captureId: captured.captureId, amount: captured.amount, currency: captured.currency } });
  } catch (err) {
    if (err instanceof PayPalError) {
      return NextResponse.json({ error: { code: "PAYPAL_ERROR", message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
