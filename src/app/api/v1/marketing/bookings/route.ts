import { creativeImage } from "@/lib/server/creative-image";
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { getOrganizerFestival } from "@/lib/organizer-auth";
import { computeEndDate } from "@/lib/server/marketing-availability";
import { sendMarketingBookingReceivedEmail } from "@/lib/server/marketing-booking-emails";
import { computeMarketingTotal, getWalletCredit, MarketingCheckoutError } from "@/lib/server/marketing-checkout";
import { capturePayPalOrder, assertPayPalAmountMatches, PayPalError } from "@/lib/paypal";
import { assertRazorpayPayment, confirmRazorpayCapture, RazorpayError } from "@/lib/razorpay";
import { issueGatewayRefund } from "@/lib/server/refund-gateway";
import { getCurrencySymbol } from "@/lib/currency";
import {
  MARKETING_ASSET_MAX_FILES, MARKETING_ASSET_MAX_BYTES, MARKETING_ASSET_MAX_MB, dataUrlByteSize,
} from "@/lib/marketing-assets";

const bodySchema = z.object({
  serviceId: z.string().min(1),
  role: z.enum(["creator", "organizer"]),
  tierKey: z.string().min(1),
  unit: z.enum(["day", "week", "month"]),
  date: z.string().min(1),
  // The buyer's detected region currency (from /api/v1/currency/context) —
  // re-validated and re-priced server-side in computeMarketingTotal, never
  // trusted as-is. Falls back to the catalog's own reference currency.
  currency: z.string().length(3).optional(),
  // Promo creative (banners/images) the buyer wants run — optional.
  assets: z
    .array(z.object({
      url: z.string().startsWith("data:image/"),
      filename: z.string().min(1).max(200),
      sizeBytes: z.number().int().nonnegative(),
    }))
    .max(MARKETING_ASSET_MAX_FILES)
    .optional()
    .default([]),
  // Which of the creator's own projects this promotes — required for role
  // "creator" only; organizer bookings always attach to their one festival.
  projectId: z.string().min(1).optional(),
  // Payment: an existing wallet credit is applied first (up to whatever's
  // available), and paidVia + the matching order/payment fields cover
  // whatever's left. "wallet" means the credit covered the booking in full —
  // no gateway fields are needed in that case.
  paidVia: z.enum(["wallet", "razorpay", "paypal"]).optional().default("wallet"),
  paypalOrderId: z.string().optional(),
  razorpayOrderId: z.string().optional(),
  razorpayPaymentId: z.string().optional(),
  razorpaySignature: z.string().optional(),
});

function walletDebtField(role: "creator" | "organizer") {
  return role === "creator" ? "creatorWalletDebt" : "organizerWalletDebt";
}

export async function POST(req: Request) {
  const { session, creatorId, creator, error } = await requireCreatorAccess("marketing", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid booking payload." } }, { status: 400 });
  }
  const { serviceId, role, tierKey, unit, date, currency: requestedCurrency, projectId, assets, paidVia, paypalOrderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = parsed.data;
  // Creator-role bookings are made for the ACTING creator (the workspace a
  // team member is working in); organizer-role bookings stay the signed-in
  // person's own.
  const userId = role === "creator" ? creatorId! : session!.user.id;
  const buyer = role === "creator" ? { name: creator!.name, email: creator!.email } : { name: session!.user.name, email: session!.user.email };

  const start = new Date(date);
  if (isNaN(start.getTime())) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid date." } }, { status: 400 });
  }

  // Authoritative size check — never trust the client-reported sizeBytes.
  const oversized = assets.find((a) => dataUrlByteSize(a.url) > MARKETING_ASSET_MAX_BYTES);
  if (oversized) {
    return NextResponse.json(
      { error: { code: "ASSET_TOO_LARGE", message: `"${oversized.filename}" is larger than the ${MARKETING_ASSET_MAX_MB} MB limit per file.` } },
      { status: 400 },
    );
  }

  for (const asset of assets) {
    if (!(await creativeImage(asset.url))) {
      return NextResponse.json({ error: { code: "INVALID_IMAGE", message: "Upload valid JPG, PNG, WebP, AVIF or GIF images." } }, { status: 400 });
    }
  }

  let festivalId: string | null = null;
  if (role === "organizer") {
    const festival = await getOrganizerFestival(userId);
    if (!festival) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "No festival found for this organizer." } }, { status: 404 });
    }
    festivalId = festival.id;
  } else {
    if (!projectId) {
      return NextResponse.json({ error: { code: "BAD_REQUEST", message: "projectId is required for creator bookings." } }, { status: 400 });
    }
    const project = await prisma.project.findFirst({ where: { id: projectId, creatorId: userId }, select: { id: true } });
    if (!project) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Project not found." } }, { status: 404 });
    }
  }

  let checkout;
  try {
    // A PayPal payment is always priced in USD (see src/lib/payment-currency.ts); Razorpay in the buyer's region currency.
    checkout = await computeMarketingTotal(userId, role, { serviceId, tierKey, unit }, paidVia === "paypal" ? "USD" : requestedCurrency);
  } catch (err) {
    if (err instanceof MarketingCheckoutError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    throw err;
  }
  const { service, tier, upgrade, basePrice, total, currency } = checkout;
  const currencySymbol = getCurrencySymbol(currency);
  // Re-fetch the full service row — computeMarketingTotal() only returns the
  // slim fields the price computation needs, but the transaction below
  // (overlap check, slotsPerUnit) and the confirmation email need the rest.
  const fullService = await prisma.marketingService.findUniqueOrThrow({ where: { id: service.id } });

  let paypalCaptureId: string | null = null;
  let razorpayVerifiedPaymentId: string | null = null;
  // The amount actually captured/verified via the gateway — kept so that if
  // the booking transaction below still fails (the last slot filled in the
  // gap between capture and the transaction, say), the payment already
  // taken from the buyer can be refunded automatically instead of silently
  // keeping their money for a booking that never happened.
  let gatewayCapturedAmount = 0;
  try {
    if (paidVia === "paypal") {
      if (!paypalOrderId) {
        return NextResponse.json({ error: { code: "MISSING_PAYPAL_ORDER", message: "Missing PayPal order reference." } }, { status: 400 });
      }
      const captured = await capturePayPalOrder(paypalOrderId);
      // Wallet credit is USD-only — see previewMarketingGatewayAmount.
      const credit = currency === "USD" ? await getWalletCredit(userId, role) : 0;
      const expectedRemaining = Math.round(Math.max(0, total - credit) * 100) / 100;
      assertPayPalAmountMatches(captured, expectedRemaining, currency);
      paypalCaptureId = captured.captureId;
      gatewayCapturedAmount = expectedRemaining;
    } else if (paidVia === "razorpay") {
      const { orderId, paymentId } = assertRazorpayPayment({ orderId: razorpayOrderId, paymentId: razorpayPaymentId, signature: razorpaySignature });
      const credit = currency === "USD" ? await getWalletCredit(userId, role) : 0;
      gatewayCapturedAmount = Math.round(Math.max(0, total - credit) * 100) / 100;
      if (gatewayCapturedAmount > 0) {
        await confirmRazorpayCapture(orderId, paymentId, gatewayCapturedAmount, currency);
      }
      razorpayVerifiedPaymentId = paymentId;
    }
  } catch (err) {
    if (err instanceof PayPalError) {
      return NextResponse.json({ error: { code: "PAYPAL_ERROR", message: err.message } }, { status: err.status });
    }
    if (err instanceof RazorpayError) {
      return NextResponse.json({ error: { code: "RAZORPAY_ERROR", message: err.message } }, { status: err.status });
    }
    throw err;
  }

  const end = computeEndDate(start, unit);

  const result = await prisma.$transaction(async (tx) => {
    // Lock the buyer's user row first so two concurrent bookings can't
    // double-spend the same wallet credit or race the same payment reference.
    await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${userId} FOR UPDATE`;

    if (paidVia === "paypal" && (paypalCaptureId || paypalOrderId)) {
      const reused = await tx.marketingBooking.findFirst({
        where: {
          OR: [
            ...(paypalCaptureId ? [{ paypalCaptureId }] : []),
            ...(paypalOrderId ? [{ paypalOrderId }] : []),
          ],
        },
        select: { id: true },
      });
      if (reused) return { booking: null, insufficientWallet: false, paymentAlreadyUsed: true };
    } else if (paidVia === "razorpay" && (razorpayVerifiedPaymentId || razorpayOrderId)) {
      const reused = await tx.marketingBooking.findFirst({
        where: {
          OR: [
            ...(razorpayVerifiedPaymentId ? [{ razorpayPaymentId: razorpayVerifiedPaymentId }] : []),
            ...(razorpayOrderId ? [{ razorpayOrderId }] : []),
          ],
        },
        select: { id: true },
      });
      if (reused) return { booking: null, insufficientWallet: false, paymentAlreadyUsed: true };
    }

    // Re-check inside the transaction so two simultaneous bookings for the
    // last open slot can't both succeed.
    const overlapping = await tx.marketingBooking.count({
      where: { serviceId, status: { in: ["pending", "approved"] }, startDate: { lt: end }, endDate: { gt: start } },
    });
    if (overlapping >= fullService.slotsPerUnit) {
      return { booking: null, insufficientWallet: false, paymentAlreadyUsed: false };
    }

    // An existing wallet credit is applied first, up to whatever's available
    // right now — re-read inside the transaction so a concurrent spend of
    // the same credit can't double-book it. It never goes toward debt: if
    // the credit doesn't cover the full total and no gateway payment was
    // made, the booking is rejected rather than opening a balance. Only for
    // USD checkouts — the wallet ledger is USD-only (see
    // previewMarketingGatewayAmount).
    const field = walletDebtField(role);
    const user = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: { [field]: true } });
    const debt = Number((user as Record<string, unknown>)[field]);
    const credit = currency === "USD" ? Math.max(0, -debt) : 0;
    const walletAmount = Math.round(Math.min(credit, total) * 100) / 100;
    const gatewayAmount = Math.round((total - walletAmount) * 100) / 100;

    if (gatewayAmount > 0.01 && paidVia === "wallet") {
      return { booking: null, insufficientWallet: true, paymentAlreadyUsed: false };
    }
    if (walletAmount > 0) {
      await tx.user.update({ where: { id: userId }, data: { [field]: { increment: walletAmount } } });
    }

    const booking = await tx.marketingBooking.create({
      data: {
        serviceId,
        userId,
        role,
        festivalId,
        projectId: role === "creator" ? projectId! : null,
        tierKey: tier.key,
        tierLabel: tier.label,
        unit,
        startDate: start,
        endDate: end,
        price: basePrice,
        currency,
        requiresUpgrade: upgrade.requiresUpgrade,
        upgradeFromTier: upgrade.requiresUpgrade ? upgrade.fromTier : null,
        upgradeToTier: upgrade.requiresUpgrade ? upgrade.toTier : null,
        upgradeAddOn: upgrade.requiresUpgrade ? upgrade.addOn : null,
        // Keeps the gateway's name even if the wallet credit happened to
        // grow enough (a rare race) to cover the whole total by the time
        // this transaction runs — a verified gateway payment was already
        // captured/confirmed above and must stay on the record either way.
        paidVia: paypalCaptureId || razorpayVerifiedPaymentId ? paidVia : "wallet",
        walletAmount,
        gatewayAmount,
        paypalOrderId: paidVia === "paypal" ? paypalOrderId : null,
        paypalCaptureId,
        razorpayOrderId: paidVia === "razorpay" ? razorpayOrderId : null,
        razorpayPaymentId: razorpayVerifiedPaymentId,
        ...(assets.length > 0
          ? { assets: { create: assets.map((a) => ({ url: a.url, filename: a.filename, sizeBytes: dataUrlByteSize(a.url) })) } }
          : {}),
      },
    });
    await logActivity(tx, {
      action: "marketing.booking",
      actor: { id: session!.user.id, role, name: session!.user.name, email: session!.user.email },
      entityType: "MarketingBooking",
      entityId: booking.id,
      summary: `${buyer.name} booked ${service.title} (${tier.label}, ${unit}) for ${currencySymbol}${total.toFixed(2)}.`,
      metadata: { serviceId, tierKey: tier.key, unit, total, walletAmount, gatewayAmount, paidVia: booking.paidVia },
      request: requestMeta(await headers()),
    });
    return { booking, insufficientWallet: false, paymentAlreadyUsed: false };
  });

  if (result.paymentAlreadyUsed) {
    // Reject without auto-refunding: this payment reference already backed a booking.
    return NextResponse.json(
      { error: { code: "PAYMENT_ALREADY_USED", message: "This payment reference has already been used for another booking." } },
      { status: 409 },
    );
  }
  if (result.insufficientWallet) {
    return NextResponse.json(
      { error: { code: "INSUFFICIENT_WALLET_BALANCE", message: "Your wallet balance doesn't fully cover this booking — choose a payment method to pay the remaining amount." } },
      { status: 409 },
    );
  }
  const booking = result.booking;
  if (!booking) {
    // The slot filled between capturing/verifying payment above and this
    // transaction running — the buyer's money was already taken for a
    // booking that didn't happen. Refund it automatically rather than
    // silently keeping it.
    let refundMessage = "That date is no longer available for this service.";
    if (gatewayCapturedAmount > 0 && (paypalCaptureId || razorpayVerifiedPaymentId)) {
      try {
        await issueGatewayRefund({
          gateway: paypalCaptureId ? "paypal" : "razorpay",
          paypalCaptureId,
          razorpayPaymentId: razorpayVerifiedPaymentId,
          amount: gatewayCapturedAmount,
          currency,
          // No RefundRequest row backs this auto-refund (it's not admin-
          // reviewed) — the captured payment's own id is just as stable a
          // key across retries of this same failed-booking refund.
          idempotencyKey: `auto-refund-${paypalCaptureId || razorpayVerifiedPaymentId}`,
        });
        refundMessage = "That date is no longer available for this service. Your payment has been refunded.";
      } catch (refundErr) {
        console.error("[marketing/bookings] Failed to auto-refund a payment for an unavailable slot:", {
          userId, serviceId, paypalCaptureId, razorpayPaymentId: razorpayVerifiedPaymentId, amount: gatewayCapturedAmount, error: refundErr,
        });
        refundMessage = "That date is no longer available for this service. We couldn't automatically refund your payment — please contact support.";
      }
    }
    if (gatewayCapturedAmount > 0 && (paypalCaptureId || razorpayVerifiedPaymentId)) {
      await logActivity(prisma, {
        action: "marketing.booking_auto_refund",
        actor: { id: session!.user.id, role, name: session!.user.name, email: session!.user.email },
        entityType: "MarketingService",
        entityId: serviceId,
        summary: `${buyer.name}'s marketing booking failed (slot unavailable) — ${refundMessage.includes("has been refunded") ? "payment auto-refunded" : "AUTO-REFUND FAILED, needs manual follow-up"} (${currencySymbol}${gatewayCapturedAmount.toFixed(2)}).`,
        metadata: { serviceId, amount: gatewayCapturedAmount, gateway: paypalCaptureId ? "paypal" : "razorpay", paymentRef: paypalCaptureId || razorpayVerifiedPaymentId, refunded: refundMessage.includes("has been refunded") },
        request: requestMeta(await headers()),
      }).catch((err) => console.error("Failed to log marketing.booking_auto_refund:", err));
    }
    return NextResponse.json({ error: { code: "UNAVAILABLE", message: refundMessage } }, { status: 409 });
  }

  await sendMarketingBookingReceivedEmail(
    { ...booking, service: { title: service.title, category: service.category } },
    buyer,
  );

  return NextResponse.json({ data: booking }, { status: 201 });
}

export async function GET(req: Request) {
  const { session, creatorId, error } = await requireCreatorAccess("marketing", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const role = searchParams.get("role");
  if (role !== "creator" && role !== "organizer") {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "role must be creator or organizer." } }, { status: 400 });
  }

  const bookings = await prisma.marketingBooking.findMany({
    where: { userId: role === "creator" ? creatorId! : session!.user.id, role },
    orderBy: { createdAt: "desc" },
    include: {
      service: { select: { title: true, category: true } },
      _count: { select: { assets: true } },
    },
  });

  return NextResponse.json({
    data: bookings.map(({ _count, ...b }) => ({ ...b, assetCount: _count.assets })),
  });
}
