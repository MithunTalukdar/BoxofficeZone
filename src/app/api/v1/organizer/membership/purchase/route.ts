import { NextResponse } from "next/server";
import { z } from "zod";
import { requireOrganizer } from "@/lib/organizer-auth";
import { purchaseMembership, MembershipActionError } from "@/lib/server/membership-actions";

const bodySchema = z.object({
  planId: z.enum(["pro", "premium"]),
  billing: z.enum(["monthly", "annual"]),
  paidVia: z.enum(["wallet", "razorpay", "paypal"]),
  couponCode: z.string().optional(),
  paypalOrderId: z.string().optional(),
  razorpayOrderId: z.string().optional(),
  razorpayPaymentId: z.string().optional(),
  razorpaySignature: z.string().optional(),
  // The buyer's detected region currency — only honored for a real
  // gateway charge; re-validated server-side in purchaseMembership.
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
    const sub = await purchaseMembership(session!.user.id, "organizer", parsed.data);
    return NextResponse.json({ data: { id: sub.id, planId: sub.planId, expiresAt: sub.expiresAt } });
  } catch (err) {
    if (err instanceof MembershipActionError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
