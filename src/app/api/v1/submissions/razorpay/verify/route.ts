import { NextResponse } from "next/server";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { z } from "zod";
import { submissionOrder, orderRejected, confirmSubmissionRazorpay } from "@/lib/server/submission-order";
import { RazorpayError } from "@/lib/razorpay";

const bodySchema = z.object({
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

export async function POST(request: Request) {
  const { creatorId, isTeamMember, error } = await requireCreatorAccess("submissions", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const order = await submissionOrder(creatorId!, "razorpay", parsed.data.razorpayOrderId);
  if (!order || (isTeamMember && order.upgradeTier)) return orderRejected();
  try {
    await confirmSubmissionRazorpay(order, parsed.data.razorpayPaymentId, parsed.data.razorpaySignature);
    return NextResponse.json({ data: { verified: true } });
  } catch (err) {
    if (err instanceof RazorpayError) {
      return NextResponse.json({ error: { code: "RAZORPAY_ERROR", message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
