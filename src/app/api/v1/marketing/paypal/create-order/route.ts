import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { computeMarketingTotal, previewMarketingGatewayAmount, MarketingCheckoutError } from "@/lib/server/marketing-checkout";
import { createPayPalOrder, PayPalError } from "@/lib/paypal";

const bodySchema = z.object({
  serviceId: z.string().min(1),
  role: z.enum(["creator", "organizer"]),
  tierKey: z.string().min(1),
  unit: z.enum(["day", "week", "month"]),
  // The buyer's detected region currency (from /api/v1/currency/context) —
  // re-validated and re-priced server-side, never trusted as-is.
  currency: z.string().length(3).optional(),
});

export async function POST(request: Request) {
  const { session, creatorId, error } = await requireCreatorAccess("marketing", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const actingId = parsed.data.role === "creator" ? creatorId! : session!.user.id;

  try {
    const { total, currency } = await // PayPal always settles in USD (see src/lib/payment-currency.ts), whatever currency the buyer browsed in.
    computeMarketingTotal(actingId, parsed.data.role, parsed.data, "USD");
    const { remaining } = await previewMarketingGatewayAmount(actingId, parsed.data.role, total, currency);
    if (!(remaining > 0)) {
      return NextResponse.json({ error: { code: "NO_PAYMENT_NEEDED", message: "Your wallet balance already covers this booking in full." } }, { status: 400 });
    }
    const { orderId } = await createPayPalOrder(remaining, currency, { description: "BoxOfficeZone marketing service booking" });
    return NextResponse.json({ data: { orderId, amount: remaining } });
  } catch (err) {
    if (err instanceof MarketingCheckoutError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    if (err instanceof PayPalError) {
      return NextResponse.json({ error: { code: "PAYPAL_ERROR", message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
