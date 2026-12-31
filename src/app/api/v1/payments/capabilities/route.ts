import { NextResponse } from "next/server";
import { getCashfreeMode, isCashfreeConfigured } from "@/lib/cashfree";
import { isStripeConfigured } from "@/lib/stripe";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

// Public non-secret flags indicating which hosted checkout providers are
// configured on the server. Never returns API keys or secrets.
export async function GET() {
  const paypal = Boolean(process.env.PAYPAL_CLIENT_ID?.trim() && process.env.PAYPAL_CLIENT_SECRET?.trim());
  const razorpay = Boolean(process.env.RAZORPAY_KEY_ID?.trim() && process.env.RAZORPAY_KEY_SECRET?.trim());
  const stripe = isStripeConfigured();
  const cashfree = isCashfreeConfigured();
  const cardProcessor: "stripe" | "cashfree" | "razorpay" | null = stripe
    ? "stripe"
    : cashfree
    ? "cashfree"
    : razorpay
    ? "razorpay"
    : null;

  return NextResponse.json(
    {
      data: {
        paypal,
        razorpay,
        stripe,
        cashfree,
        card: Boolean(cardProcessor),
        cardProcessor,
        cashfreeEnv: getCashfreeMode(),
      },
    },
    { headers: NO_STORE },
  );
}
