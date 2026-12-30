import { NextResponse } from "next/server";
import { z } from "zod";
import { requireOrganizer } from "@/lib/organizer-auth";
import { previewInviteCreditCharge, InviteCreditActionError } from "@/lib/server/inviteCredits";
import { createPayPalOrder, PayPalError } from "@/lib/paypal";

const bodySchema = z.object({
  credits: z.number().int().positive(),
  billing: z.enum(["monthly", "annual"]),
  // The buyer's detected region currency (from /api/v1/currency/context) —
  // re-priced server-side, never trusted as-is.
  currency: z.string().length(3).optional(),
});

export async function POST(request: Request) {
  const { session, error } = await requireOrganizer();
  if (error) return error;
  void session;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  try {
    const { amount, currency } = await previewInviteCreditCharge(parsed.data, parsed.data.currency, "paypal");
    if (!(amount > 0)) {
      return NextResponse.json({ error: { code: "INVALID_AMOUNT", message: "Nothing to charge." } }, { status: 400 });
    }
    const { orderId } = await createPayPalOrder(amount, currency, { description: "BoxOfficeZone submitter invite credits" });
    return NextResponse.json({ data: { orderId, amount, currency } });
  } catch (err) {
    if (err instanceof InviteCreditActionError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    if (err instanceof PayPalError) {
      return NextResponse.json({ error: { code: "PAYPAL_ERROR", message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
