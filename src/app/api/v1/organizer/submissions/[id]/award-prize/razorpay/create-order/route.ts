import { NextResponse } from "next/server";
import { z } from "zod";
import { requireOrganizer } from "@/lib/organizer-auth";
import { createPrizeRazorpayOrder, PrizeAwardError } from "@/lib/server/creator-earnings";
import { RazorpayError } from "@/lib/razorpay";

const bodySchema = z.object({
  amount: z.number().positive().max(1_000_000),
});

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
    const order = await createPrizeRazorpayOrder(session!.user.id, id, parsed.data.amount);
    return NextResponse.json({ data: order });
  } catch (err) {
    if (err instanceof PrizeAwardError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    if (err instanceof RazorpayError) {
      return NextResponse.json({ error: { code: "RAZORPAY_ERROR", message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
