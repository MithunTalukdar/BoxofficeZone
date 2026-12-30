import { NextResponse } from "next/server";
import { z } from "zod";
import { requireOrganizer } from "@/lib/organizer-auth";
import { awardSubmissionPrize, PrizeAwardError } from "@/lib/server/creator-earnings";

const bodySchema = z.object({
  amount: z.number().positive().max(1_000_000),
  selectionStatus: z.enum(["Award/Prize Winner", "Winner"]),
  paidVia: z.enum(["wallet", "razorpay", "paypal"]).default("wallet"),
  paypalOrderId: z.string().optional(),
  razorpayOrderId: z.string().optional(),
  razorpayPaymentId: z.string().optional(),
  razorpaySignature: z.string().optional(),
});

// Awarding a prize debits the organizer owner's wallet credit or charges a
// payment gateway, so it remains owner-only (matching award-prize/*/create-order).
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const { id } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  try {
    const { submission } = await awardSubmissionPrize(session!.user.id, id, parsed.data);
    return NextResponse.json({
      data: {
        id: submission.id,
        selectionStatus: submission.selectionStatus,
        prizeAmount: Number(submission.prizeAmount),
        prizeCurrency: submission.prizeCurrency,
        prizeAwardedAt: submission.prizeAwardedAt,
      },
    });
  } catch (err) {
    if (err instanceof PrizeAwardError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
