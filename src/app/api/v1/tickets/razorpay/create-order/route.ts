import { NextResponse } from "next/server";
import { ticketCart, verifyAvailability, rememberTicketOrder } from "@/lib/server/ticket-checkout";
import { prisma } from "@/lib/auth";
import { computeCheckoutTotals, TicketPricingError } from "@/lib/server/ticket-pricing";
import { createRazorpayOrder, RazorpayError } from "@/lib/razorpay";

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
    const totals = await computeCheckoutTotals(prisma, parsed.data, parsed.data.checkoutCurrency);
    const { grandTotal, currency } = totals;
    await verifyAvailability(parsed.data);
    if (!(grandTotal > 0)) {
      return NextResponse.json({ error: { code: "INVALID_AMOUNT", message: "Nothing to charge." } }, { status: 400 });
    }
    const order = await createRazorpayOrder(grandTotal, currency, { receipt: `ticket_${Date.now()}` });
    await rememberTicketOrder("razorpay", order.orderId, parsed.data, totals);
    return NextResponse.json({ data: order });
  } catch (err) {
    if (err instanceof TicketPricingError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    if (err instanceof RazorpayError) {
      return NextResponse.json({ error: { code: "RAZORPAY_ERROR", message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
