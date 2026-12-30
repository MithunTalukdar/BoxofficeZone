import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizer } from "@/lib/organizer-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { getStreamingPlanPricing } from "@/lib/server/pricing";
import { capturePayPalOrder, assertPayPalAmountMatches, PayPalError } from "@/lib/paypal";
import { assertRazorpayPayment, confirmRazorpayCapture, RazorpayError } from "@/lib/razorpay";

const bodySchema = z.object({
  planId: z.enum(["basic", "standard", "premium"]),
  // "wallet" is Pay Later — nothing is charged now and the price is added to
  // the organizer's outstanding wallet balance, which incoming revenue then
  // settles automatically (see src/lib/server/organizer-wallet.ts). The other
  // two actually collect the money, same as every other paid feature.
  paidVia: z.enum(["wallet", "razorpay", "paypal"]),
  paypalOrderId: z.string().optional(),
  razorpayOrderId: z.string().optional(),
  razorpayPaymentId: z.string().optional(),
  razorpaySignature: z.string().optional(),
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
  const body = parsed.data;
  const plan = (await getStreamingPlanPricing())[body.planId];
  const userId = session!.user.id;

  // Fail fast before charging a gateway if Pay Later is blocked by existing debt.
  if (body.paidVia === "wallet") {
    const current = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { organizerWalletDebt: true } });
    if (Number(current.organizerWalletDebt) > 0) {
      return NextResponse.json(
        {
          error: {
            code: "OUTSTANDING_BALANCE",
            message: "Clear your outstanding wallet balance with a real payment method before choosing Pay Later again.",
          },
        },
        { status: 409 },
      );
    }
  }

  // Collect the money BEFORE anything is granted. A capture/verify failure
  // leaves no plan row and no wallet movement, so a failed payment can simply
  // be retried from the same checkout.
  let paypalCaptureId: string | null = null;
  let razorpayPaymentId: string | null = null;
  if (body.paidVia === "paypal") {
    if (!body.paypalOrderId) {
      return NextResponse.json(
        { error: { code: "MISSING_PAYPAL_ORDER", message: "Missing PayPal order reference." } },
        { status: 400 },
      );
    }
    try {
      const captured = await capturePayPalOrder(body.paypalOrderId);
      assertPayPalAmountMatches(captured, plan.price);
      paypalCaptureId = captured.captureId;
    } catch (err) {
      if (err instanceof PayPalError) {
        return NextResponse.json({ error: { code: "PAYPAL_ERROR", message: err.message } }, { status: err.status });
      }
      throw err;
    }
  } else if (body.paidVia === "razorpay") {
    try {
      const { orderId, paymentId } = assertRazorpayPayment({
        orderId: body.razorpayOrderId,
        paymentId: body.razorpayPaymentId,
        signature: body.razorpaySignature,
      });
      await confirmRazorpayCapture(orderId, paymentId, plan.price, "USD");
      razorpayPaymentId = paymentId;
    } catch (err) {
      if (err instanceof RazorpayError) {
        return NextResponse.json({ error: { code: "RAZORPAY_ERROR", message: err.message } }, { status: err.status });
      }
      throw err;
    }
  }

  const reqMeta = requestMeta(await headers());

  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${userId} FOR UPDATE`;

    if (body.paidVia === "paypal" && (paypalCaptureId || body.paypalOrderId)) {
      const reused = await tx.organizerStreamingPlan.findFirst({
        where: {
          OR: [
            ...(paypalCaptureId ? [{ paypalCaptureId }] : []),
            ...(body.paypalOrderId ? [{ paypalOrderId: body.paypalOrderId }] : []),
          ],
        },
        select: { id: true },
      });
      if (reused) return { conflict: "PAYMENT_ALREADY_USED" as const, streamingPlan: null };
    } else if (body.paidVia === "razorpay" && razorpayPaymentId) {
      const reused = await tx.organizerStreamingPlan.findFirst({
        where: { OR: [{ razorpayPaymentId }, ...(body.razorpayOrderId ? [{ razorpayOrderId: body.razorpayOrderId }] : [])] },
        select: { id: true },
      });
      if (reused) return { conflict: "PAYMENT_ALREADY_USED" as const, streamingPlan: null };
    } else if (body.paidVia === "wallet") {
      const lockedUser = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { organizerWalletDebt: true } });
      if (Number(lockedUser.organizerWalletDebt) > 0) {
        return { conflict: "OUTSTANDING_BALANCE" as const, streamingPlan: null };
      }
      // Pay Later: the plan row itself is the expense record (see
      // src/lib/server/organizer-expenses.ts) — deliberately no
      // WalletAdjustment here, which would double-count the same purchase in
      // Payments & Expenses. Matches how invite-credit packs are billed.
      await tx.user.update({
        where: { id: userId },
        data: { organizerWalletDebt: { increment: Math.round(plan.price * 100) / 100 } },
      });
    }

    const gatewayRefs = {
      paypalOrderId: body.paidVia === "paypal" ? body.paypalOrderId ?? null : null,
      paypalCaptureId,
      razorpayOrderId: body.paidVia === "razorpay" ? body.razorpayOrderId ?? null : null,
      razorpayPaymentId,
    };

    const created = await tx.organizerStreamingPlan.upsert({
      where: { organizerId: userId },
      create: { organizerId: userId, planId: body.planId, storageGB: plan.storageGB, price: plan.price, paidVia: body.paidVia, ...gatewayRefs },
      update: { planId: body.planId, storageGB: plan.storageGB, price: plan.price, paidVia: body.paidVia, purchasedAt: new Date(), ...gatewayRefs },
    });

    await logActivity(tx, {
      action: "streaming_plan.purchase",
      actor: { id: userId, role: "organizer", name: session!.user.name, email: session!.user.email },
      entityType: "OrganizerStreamingPlan",
      entityId: created.id,
      summary: `${session!.user.name} purchased the ${plan.name} streaming plan (${body.paidVia === "wallet" ? "wallet — pay later" : body.paidVia}).`,
      metadata: { planId: body.planId, price: plan.price, storageGB: plan.storageGB, paidVia: body.paidVia, ...gatewayRefs },
      request: reqMeta,
    });

    return { conflict: null, streamingPlan: created };
  });

  if (result.conflict === "OUTSTANDING_BALANCE") {
    return NextResponse.json(
      {
        error: {
          code: "OUTSTANDING_BALANCE",
          message: "Clear your outstanding wallet balance with a real payment method before choosing Pay Later again.",
        },
      },
      { status: 409 },
    );
  }
  if (result.conflict === "PAYMENT_ALREADY_USED") {
    return NextResponse.json(
      { error: { code: "PAYMENT_ALREADY_USED", message: "This payment reference has already been used." } },
      { status: 409 },
    );
  }

  return NextResponse.json({ data: result.streamingPlan }, { status: 201 });
}
