import { NextResponse } from "next/server";
import { z } from "zod";
import { assertDonatable, convertDonationAmount, DonationActionError } from "@/lib/server/festival-donations";
import { createPayPalOrder, PayPalError } from "@/lib/paypal";
import { parseCurrencyCode } from "@/lib/currency";

const bodySchema = z.object({
  festivalId: z.string().min(1),
  amount: z.number().positive().max(1_000_000),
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
    // The amount is entered/shown in the festival's own currency (see
    // DonationModal), but PayPal doesn't support settling in every currency
    // this app offers (e.g. INR) — same constraint as ticket checkout, see
    // tickets/paypal/create-order — so it's always charged in its
    // USD-equivalent here; purchaseDonation redoes this same conversion to
    // verify the captured amount.
    const currencyCode = parseCurrencyCode(festival.currency);
    const usdAmount = await convertDonationAmount(parsed.data.amount, currencyCode, "USD");
    const { orderId } = await createPayPalOrder(usdAmount, "USD", { description: "BoxOfficeZone festival donation" });
    return NextResponse.json({ data: { orderId, amount: usdAmount } });
  } catch (err) {
    if (err instanceof DonationActionError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    if (err instanceof PayPalError) {
      return NextResponse.json({ error: { code: "PAYPAL_ERROR", message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
