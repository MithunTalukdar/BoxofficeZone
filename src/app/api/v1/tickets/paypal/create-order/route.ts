import { NextResponse } from "next/server";
import { ticketCart, verifyAvailability, rememberTicketOrder } from "@/lib/server/ticket-checkout";
import { prisma } from "@/lib/auth";
import { computeCheckoutTotals, TicketPricingError } from "@/lib/server/ticket-pricing";
import { createPayPalOrder, PayPalError } from "@/lib/paypal";

const bodySchema = ticketCart.required({ holdId: true });

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  try {
    // PayPal orders are always priced in USD — the buttons SDK is loaded
    // with a fixed currency (see PayPalPayButton.tsx), and PayPal itself
    // doesn't support settling in every currency this app offers (e.g.
    // INR). Ignore the visitor's checkout currency here; Razorpay is the
    // one that charges in the visitor's local currency.
    const totals = await computeCheckoutTotals(prisma, parsed.data, "USD");
    const { grandTotal, currency } = totals;
    await verifyAvailability(parsed.data);
    if (!(grandTotal > 0)) {
      return NextResponse.json({ error: { code: "INVALID_AMOUNT", message: "Nothing to charge." } }, { status: 400 });
    }
    const { orderId } = await createPayPalOrder(grandTotal, currency, { description: "BoxOfficeZone ticket order" });
    await rememberTicketOrder("paypal", orderId, parsed.data, totals);
    return NextResponse.json({ data: { orderId, amount: grandTotal, currency } });
  } catch (err) {
    if (err instanceof TicketPricingError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    if (err instanceof PayPalError) {
      return NextResponse.json({ error: { code: "PAYPAL_ERROR", message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
