import { NextResponse } from "next/server";
import { z } from "zod";
import { requireOrganizer } from "@/lib/organizer-auth";
import { previewMembershipCharge, MembershipActionError } from "@/lib/server/membership-actions";
import { createPayPalOrder, PayPalError } from "@/lib/paypal";

const bodySchema = z.object({
  planId: z.enum(["pro", "premium"]),
  billing: z.enum(["monthly", "annual"]),
  couponCode: z.string().optional(),
  // The buyer's detected region currency (from /api/v1/currency/context) —
  // re-validated and re-priced server-side, never trusted as-is.
  currency: z.string().length(3).optional(),
});

export async function POST(request: Request) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  try {
    const { amount, currency } = await previewMembershipCharge(session!.user.id, "organizer", parsed.data, "USD");
    if (!(amount > 0)) {
      return NextResponse.json({ error: { code: "INVALID_AMOUNT", message: "Nothing to charge." } }, { status: 400 });
    }
    const { orderId } = await createPayPalOrder(amount, currency, { description: "BoxOfficeZone organizer membership" });
    return NextResponse.json({ data: { orderId, amount } });
  } catch (err) {
    if (err instanceof MembershipActionError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    if (err instanceof PayPalError) {
      return NextResponse.json({ error: { code: "PAYPAL_ERROR", message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
