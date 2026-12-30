import { NextResponse } from "next/server";
import { z } from "zod";
import { requireOrganizer } from "@/lib/organizer-auth";
import { purchaseInviteCredits, InviteCreditActionError } from "@/lib/server/inviteCredits";

const bodySchema = z.object({
  credits: z.number().int().positive(),
  billing: z.enum(["monthly", "annual"]),
  // Credits are paid for up front through a gateway — there is no "Pay Later" (wallet) option.
  paidVia: z.enum(["razorpay", "paypal"]),
  // The buyer's region currency — re-priced and re-verified server-side.
  currency: z.string().length(3).optional(),
  paypalOrderId: z.string().optional(),
  razorpayOrderId: z.string().optional(),
  razorpayPaymentId: z.string().optional(),
  razorpaySignature: z.string().optional(),
});

// Anyone with an organizer account can buy a Submitter Invite Credit pack,
// regardless of their current membership plan (including Standard/free).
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
    const purchase = await purchaseInviteCredits(session!.user.id, parsed.data);
    return NextResponse.json({ data: { id: purchase.id, credits: purchase.credits, expiresAt: purchase.expiresAt } });
  } catch (err) {
    if (err instanceof InviteCreditActionError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
