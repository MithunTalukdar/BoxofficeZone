import { NextResponse } from "next/server";
import { z } from "zod";
import { requireOrganizer } from "@/lib/organizer-auth";
import { getStreamingPlanPricing } from "@/lib/server/pricing";
import { createRazorpayOrder, RazorpayError } from "@/lib/razorpay";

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
    // client — the purchase route re-reads the same table and rejects a
    // captured payment whose amount doesn't match.
    const plan = (await getStreamingPlanPricing())[parsed.data.planId];
    if (!(plan.price > 0)) {
      return NextResponse.json({ error: { code: "INVALID_AMOUNT", message: "Nothing to charge." } }, { status: 400 });
    }
    const order = await createRazorpayOrder(plan.price, "USD", { receipt: `streaming_plan_${Date.now()}` });
    return NextResponse.json({ data: order });
  } catch (err) {
    if (err instanceof RazorpayError) {
      return NextResponse.json({ error: { code: "RAZORPAY_ERROR", message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
