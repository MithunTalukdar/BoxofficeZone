import { NextResponse } from "next/server";
import { z } from "zod";
import { requireOrganizer } from "@/lib/organizer-auth";
import { previewMembershipCharge, MembershipActionError } from "@/lib/server/membership-actions";
import { createRazorpayOrder, RazorpayError } from "@/lib/razorpay";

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
    const { amount, currency } = await previewMembershipCharge(session!.user.id, "organizer", parsed.data, parsed.data.currency);
    if (!(amount > 0)) {
      return NextResponse.json({ error: { code: "INVALID_AMOUNT", message: "Nothing to charge." } }, { status: 400 });
    }
    const order = await createRazorpayOrder(amount, currency, { receipt: `organizer_membership_${Date.now()}` });
    return NextResponse.json({ data: order });
  } catch (err) {
    if (err instanceof MembershipActionError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    if (err instanceof RazorpayError) {
      return NextResponse.json({ error: { code: "RAZORPAY_ERROR", message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
