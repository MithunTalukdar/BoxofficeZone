import { NextResponse } from "next/server";
import { z } from "zod";
import { requireOrganizer } from "@/lib/organizer-auth";
import { getStreamingPlanPricing } from "@/lib/server/pricing";
import { createPayPalOrder, PayPalError } from "@/lib/paypal";

const bodySchema = z.object({
  planId: z.enum(["basic", "standard", "premium"]),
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
    // Priced server-side from the admin's own pricing table, never from the
    // client — the purchase route re-reads the same table and asserts the
    // captured amount matches before the plan is granted.
    const plan = (await getStreamingPlanPricing())[parsed.data.planId];
    if (!(plan.price > 0)) {
      return NextResponse.json({ error: { code: "INVALID_AMOUNT", message: "Nothing to charge." } }, { status: 400 });
    }
    const { orderId } = await createPayPalOrder(plan.price, "USD", {
      description: `BoxOfficeZone ${plan.name} streaming plan`,
    });
    return NextResponse.json({ data: { orderId, amount: plan.price } });
  } catch (err) {
    if (err instanceof PayPalError) {
      return NextResponse.json({ error: { code: "PAYPAL_ERROR", message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
