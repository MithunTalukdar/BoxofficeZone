import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { requestMeta } from "@/lib/activity-log";
import { purchaseDonation, DonationActionError } from "@/lib/server/festival-donations";

const bodySchema = z.object({
  festivalId: z.string().min(1),
  amount: z.number().positive().max(1_000_000),
  donorName: z.string().optional(),
  donorEmail: z.string().email().optional().or(z.literal("")),
  message: z.string().optional(),
  paidVia: z.enum(["wallet", "razorpay", "paypal"]).optional().default("razorpay"),
  paypalOrderId: z.string().optional(),
  razorpayOrderId: z.string().optional(),
  razorpayPaymentId: z.string().optional(),
  razorpaySignature: z.string().optional(),
  // Must match whatever was sent to donate/razorpay/create-order for this
  // same payment — see resolveDonationRazorpayCharge.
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
  const b = parsed.data;

  // Donating is open to anyone — signed in or not — so the session is only
  // used (when present) to attribute the donation and to unlock wallet-
  // balance payment, never required.
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);

  try {
    const reqHeaders = await headers();
    const { bookingRef } = await purchaseDonation({
      request: requestMeta(reqHeaders),
      festivalId: b.festivalId,
      amount: b.amount,
      donorName: b.donorName,
      donorEmail: b.donorEmail || undefined,
      message: b.message,
      paidVia: b.paidVia,
      paypalOrderId: b.paypalOrderId,
      razorpayOrderId: b.razorpayOrderId,
      razorpayPaymentId: b.razorpayPaymentId,
      razorpaySignature: b.razorpaySignature,
      checkoutCurrency: b.checkoutCurrency,
      session: session?.user ? { id: session.user.id, name: session.user.name, email: session.user.email } : null,
    });
    return NextResponse.json({ data: { bookingRef } }, { status: 201 });
  } catch (err) {
    if (err instanceof DonationActionError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
