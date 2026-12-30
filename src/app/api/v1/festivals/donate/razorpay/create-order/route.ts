import { NextResponse } from "next/server";
import { z } from "zod";
import { assertDonatable, DonationActionError, resolveDonationRazorpayCharge } from "@/lib/server/festival-donations";
import { createRazorpayOrder, RazorpayError } from "@/lib/razorpay";
import { parseCurrencyCode } from "@/lib/currency";

const bodySchema = z.object({
  festivalId: z.string().min(1),
  amount: z.number().positive().max(1_000_000),
  // The currency the visitor is checking out in (see /api/v1/currency/context)
  // — matches ticket/submission checkout so the actual Razorpay popup opens
  // in the currency the visitor was shown, not always the festival's own.
  checkoutCurrency: z.string().length(3).optional(),
});

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  try {
    const festival = await assertDonatable(parsed.data.festivalId, parsed.data.amount);
    const { currency, amount } = await resolveDonationRazorpayCharge(
      parseCurrencyCode(festival.currency),
      parsed.data.amount,
      parsed.data.checkoutCurrency,
    );
    const order = await createRazorpayOrder(amount, currency, { receipt: `donation_${Date.now()}` });
    return NextResponse.json({ data: order });
  } catch (err) {
    if (err instanceof DonationActionError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    if (err instanceof RazorpayError) {
      return NextResponse.json({ error: { code: "RAZORPAY_ERROR", message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
