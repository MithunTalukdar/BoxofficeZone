import { randomInt } from "node:crypto";
import { cartHash, requireBuyer, ticketLines, verifyAvailability } from "@/lib/server/ticket-checkout";
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/auth";
import { isDiscountCodeUsable } from "@/lib/discount-code";
import { createNotification } from "@/lib/notifications";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { sendBookingConfirmationEmail } from "@/lib/server/booking-confirmation";
import { computeTicketGrandTotal, convertGrandTotal, TicketPricingError } from "@/lib/server/ticket-pricing";
import { capturePayPalOrder, assertPayPalAmountMatches, PayPalError } from "@/lib/paypal";
import { assertRazorpayPayment, confirmRazorpayCapture, RazorpayError } from "@/lib/razorpay";
import { getExchangeRate } from "@/lib/server/geo-currency";
import { settleOrganizerDebtFromRevenue } from "@/lib/server/organizer-wallet";
import { notifyDiscountCodeRedeemed } from "@/lib/server/discount-code-emails";

const customAnswersSchema = z.object({
  address: z.string().optional(),
  gender: z.string().optional(),
  dateOfBirth: z.string().optional(),
  custom: z.record(z.string(), z.string()).optional(),
});

const bodySchema = z.object({
  festivalId: z.string().min(1),
  buyerName: z.string().min(1),
  buyerEmail: z.string().email(),
  buyerPhone: z.string().optional(),
  customAnswers: customAnswersSchema.nullable().optional(),
  discountCode: z.string().optional(),
  ticketProtection: z.boolean().optional(),
  holdId: z.string().uuid().optional(),
  freeRequestId: z.string().uuid().optional(),
  paidVia: z.enum(["razorpay", "paypal", "free"]).optional().default("razorpay"),
  checkoutCurrency: z.string().length(3).optional(),
  paypalOrderId: z.string().optional(),
  razorpayOrderId: z.string().optional(),
  razorpayPaymentId: z.string().optional(),
  razorpaySignature: z.string().optional(),
  tickets: ticketLines,
});

class PurchaseError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function generateBookingRef() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let ref = "BZ";
  for (let i = 0; i < 6; i++) ref += chars[randomInt(chars.length)];
  return ref;
}

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;
  const reqMeta = requestMeta(await headers());

  let paypalCaptureId: string | null = null;
  let razorpayPaymentId: string | null = null;
  const orderId = b.paidVia === "free" ? b.freeRequestId : b.paidVia === "paypal" ? b.paypalOrderId : b.razorpayOrderId;
  if (!orderId) return NextResponse.json({ error: { code: "MISSING_ORDER", message: "Missing checkout reference." } }, { status: 400 });
  const gateway_orderId = { gateway: b.paidVia, orderId };
  const hash = cartHash(b);
  const conflict = () => NextResponse.json({ error: { code: "ORDER_MISMATCH", message: "This order does not match the selected tickets." } }, { status: 409 });
  const confirmation = (order: { bookingRef: string | null; amount: Prisma.Decimal | number; currency: string; exchangeRate: number }, status = 200) =>
    NextResponse.json({ data: { bookingRef: order.bookingRef, amount: Number(order.amount), currency: order.currency, exchangeRate: order.exchangeRate } }, { status });
  const prior = await prisma.ticketCheckout.findUnique({ where: { gateway_orderId } });
  if (prior && prior.cartHash !== hash) return conflict();
  if (prior?.bookingRef) return confirmation(prior);
  if (b.paidVia !== "free" && (!prior || !b.holdId)) return conflict();
  const checkoutRate = prior?.exchangeRate ?? 1;
  let checkoutCurrency = prior?.currency ?? "";
  let usdRate = 1;
  const matches = (totals: Awaited<ReturnType<typeof computeTicketGrandTotal>>) => b.paidVia === "free"
    ? totals.basePrice === 0 && totals.grandTotal === 0
    : totals.grandTotal > 0 && totals.grandTotal === Number(prior?.amount);
  try {
    const totals = convertGrandTotal(await computeTicketGrandTotal(prisma, b), checkoutRate);
    if (!matches(totals)) return conflict();
    checkoutCurrency ||= totals.currencyCode;
    if (!b.holdId) await requireBuyer(b.buyerEmail);
    await verifyAvailability(b);
    if (totals.grandTotal > 0 && checkoutCurrency !== "USD") {
      const rate = await getExchangeRate(checkoutCurrency, "USD");
      if (!rate || rate < 0 || !Number.isFinite(rate)) throw new TicketPricingError(503, "RATE_UNAVAILABLE", "Cannot verify settlement currency.");
      usdRate = rate;
    }

    if (b.paidVia === "paypal") {
      if (!b.paypalOrderId) {
        return NextResponse.json({ error: { code: "MISSING_PAYPAL_ORDER", message: "Missing PayPal order reference." } }, { status: 400 });
      }
      const captured = await capturePayPalOrder(b.paypalOrderId);
      assertPayPalAmountMatches(captured, totals.grandTotal, checkoutCurrency);
      paypalCaptureId = captured.captureId;
    } else if (b.paidVia === "razorpay") {
      const { paymentId } = assertRazorpayPayment({
        orderId: b.razorpayOrderId,
        paymentId: b.razorpayPaymentId,
        signature: b.razorpaySignature,
      });
      await confirmRazorpayCapture(orderId, paymentId, totals.grandTotal, checkoutCurrency);
      razorpayPaymentId = paymentId;
    }
  } catch (err) {
    if (err instanceof TicketPricingError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    if (err instanceof PayPalError) {
      return NextResponse.json({ error: { code: "PAYPAL_ERROR", message: err.message } }, { status: err.status });
    }
    if (err instanceof RazorpayError) {
      return NextResponse.json({ error: { code: "RAZORPAY_ERROR", message: err.message } }, { status: err.status });
    }
    throw err;
  }

  try {
    const { bookingRef, discountRedeemed, festivalName, organizerId } = await prisma.$transaction(async (tx) => {
      // Acquire locks in the same order for every cart. Capacity and price are
      // checked again after waiting for any competing booking to commit.
      const ids = b.tickets.map(t => t.ticketTypeId);
      await tx.$queryRaw`SELECT id FROM ticket_type WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE`;
      await verifyAvailability(b, tx);
      if (b.holdId) {
        const consumed = await tx.ticketHold.deleteMany({ where: { holdId: b.holdId, expiresAt: { gt: new Date() } } });
        if (consumed.count !== ids.length) throw new PurchaseError(409, "INVALID_HOLD", "Reservation is no longer valid.");
      }
      if (b.paidVia === "free") {
        await tx.ticketCheckout.create({ data: { ...gateway_orderId, cartHash: hash, amount: 0, currency: checkoutCurrency, exchangeRate: 1 } });
      }
      if (b.discountCode) {
        await tx.$queryRaw`SELECT id FROM discount_code WHERE "festivalId" = ${b.festivalId} AND code = ${b.discountCode.toUpperCase()} FOR UPDATE`;
      }
      const totals = convertGrandTotal(await computeTicketGrandTotal(tx, b), checkoutRate);
      if (!matches(totals)) throw new PurchaseError(409, "PRICE_CHANGED", "The ticket price has changed.");
      const feeLines = totals.feeLines;
      const cartDiscount = totals.discount;
      const festival = await tx.festival.findUnique({ where: { id: b.festivalId } });
      if (!festival || festival.approvalStatus !== "approved" || festival.suspended) {
        throw new PurchaseError(404, "NOT_FOUND", "Festival not found.");
      }

      let discount: { code: string; type: string; value: number; isWaiver: boolean } | null = null;
      if (b.discountCode) {
        const dc = await tx.discountCode.findUnique({
          where: { festivalId_code: { festivalId: b.festivalId, code: b.discountCode.toUpperCase() } },
        });
        if (!dc || !isDiscountCodeUsable(dc, "tickets")) {
          throw new PurchaseError(400, "INVALID_CODE", "Invalid or expired coupon code.");
        }
        discount = { code: dc.code, type: dc.type, value: Number(dc.value), isWaiver: dc.isDeadlineWaiver };
      }

      const feeByType = new Map(feeLines.map((l) => [l.ticketTypeId, l]));
      const lines: {
        ticketTypeId: string;
        quantity: number;
        unitPrice: number;
        total: number;
        discountAmount: number;
        platformFeePct: number;
        platformFeeAmount: number;
        organizerNet: number;
        feePassedToBuyer: boolean;
        venueId: string | null;
        title: string | null;
        eventDate: string | null;
        eventTime: string | null;
        eventTimeTo: string | null;
      }[] = [];
      for (const t of b.tickets) {
        const ticketType = await tx.ticketType.findFirst({
          where: { id: t.ticketTypeId, festivalId: b.festivalId, archived: false },
          include: { venueDates: true },
        });
        if (!ticketType) throw new PurchaseError(404, "NOT_FOUND", "One of the selected ticket types no longer exists.");

        // Sales window — a category only sells between its salesStart and
        // salesEnd. Either bound unset means "no limit on that side" (an
        // unset salesStart lists it immediately). Mirrors the public
        // listing filter in mapTicketTypesToConfig so a stale or crafted
        // request can't buy outside the window.
        const nowTs = new Date();
        if (ticketType.salesStart && nowTs < ticketType.salesStart) {
          throw new PurchaseError(409, "NOT_ON_SALE", `"${ticketType.name}" tickets aren't on sale yet.`);
        }
        if (ticketType.salesEnd && nowTs > ticketType.salesEnd) {
          throw new PurchaseError(409, "SALES_CLOSED", `Ticket sales for "${ticketType.name}" have closed.`);
        }

        const ordered = await tx.ticketOrder.aggregate({
          where: { ticketTypeId: t.ticketTypeId, status: { not: "Refunded" } },
          _sum: { quantity: true, refundedQuantity: true },
        });
        const remaining = ticketType.quantity - ((ordered._sum.quantity ?? 0) - (ordered._sum.refundedQuantity ?? 0));
        if (t.quantity > remaining) {
          throw new PurchaseError(409, "SOLD_OUT", `Only ${Math.max(remaining, 0)} "${ticketType.name}" ticket(s) remaining.`);
        }

        let venueId: string | null = null;
        let title: string | null = null;
        let eventDate: string | null = ticketType.date;
        let eventTime: string | null = ticketType.time;
        let eventTimeTo: string | null = null;
        if (ticketType.venueDates.length > 0) {
          const slot = ticketType.venueDates.find((vd) => vd.venueId === t.venueId && vd.date === t.date && vd.time === (t.time || null));
          if (!slot) throw new PurchaseError(400, "INVALID_SLOT", `Please select a valid venue, date, and time for "${ticketType.name}".`);
          venueId = slot.venueId;
          title = slot.title;
          eventDate = slot.date;
          eventTime = slot.time;
          eventTimeTo = slot.timeTo;
        }

        const unitPrice = Math.round(Number(ticketType.price) * checkoutRate * 100) / 100;
        const fl = feeByType.get(t.ticketTypeId);
        const total = fl?.face ?? Math.round(unitPrice * t.quantity * 100) / 100;
        lines.push({
          ticketTypeId: t.ticketTypeId,
          quantity: t.quantity,
          unitPrice,
          total,
          discountAmount: 0, // prorated below, once every line's face value is known
          platformFeePct: fl?.feePct ?? 0,
          platformFeeAmount: fl?.fee ?? 0,
          organizerNet: fl?.organizerNet ?? total,
          feePassedToBuyer: fl?.passedToBuyer ?? false,
          venueId, title, eventDate, eventTime, eventTimeTo,
        });
      }

      // A coupon is applied once to the whole cart's grand total, not per
      // ticket type — prorate it across lines by face-value share so each
      // TicketOrder row can later recover what it actually collected via
      // `total - discountAmount` (see the field's schema comment). The last
      // line absorbs the rounding remainder so the shares always sum to
      // exactly `cartDiscount`.
      if (cartDiscount > 0 && lines.length > 0) {
        const faceSum = lines.reduce((s, l) => s + l.total, 0);
        if (faceSum > 0) {
          let allocated = 0;
          lines.forEach((line, i) => {
            if (i === lines.length - 1) {
              line.discountAmount = Math.round((cartDiscount - allocated) * 100) / 100;
            } else {
              const share = Math.round((cartDiscount * (line.total / faceSum)) * 100) / 100;
              line.discountAmount = share;
              allocated += share;
            }
          });
        }
      }

      // A single checkout can only ever book one venue/date/time slot — buyers
      // may mix multiple ticket TYPES, but not different showtimes/venues in
      // the same purchase. The UI already enforces this (StepTickets only
      // ever submits ticket types from one selected slot); this is the
      // server-side backstop against a crafted request.
      const distinctSlots = new Set(lines.map((l) => `${l.venueId ?? "none"}::${l.eventDate ?? "none"}::${l.eventTime ?? "none"}`));
      if (distinctSlots.size > 1) {
        throw new PurchaseError(400, "MIXED_SLOTS", "All tickets in a single purchase must be for the same venue, date, and time.");
      }

      let ref = "";
      for (let attempt = 0; attempt < 5; attempt++) {
        const candidate = generateBookingRef();
        const existing = await tx.ticketOrder.findFirst({ where: { bookingRef: candidate } });
        if (!existing) {
          ref = candidate;
          break;
        }
      }
      if (!ref) throw new PurchaseError(500, "INTERNAL_ERROR", "Failed to generate a booking reference.");

      const claim = await tx.ticketCheckout.updateMany({
        where: { ...gateway_orderId, cartHash: hash, bookingRef: null },
        data: { bookingRef: ref, paymentId: paypalCaptureId ?? razorpayPaymentId },
      });
      if (claim.count !== 1) throw new PurchaseError(409, "ORDER_USED", "This checkout has already been used.");
      for (const line of lines) {
        await tx.ticketOrder.create({
          data: {
            festivalId: b.festivalId,
            ticketTypeId: line.ticketTypeId,
            buyerName: b.buyerName,
            buyerEmail: b.buyerEmail,
            buyerPhone: b.buyerPhone || null,
            customAnswers: b.customAnswers ?? Prisma.JsonNull,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            total: line.total,
            discountAmount: line.discountAmount,
            currency: checkoutCurrency,
            platformFeePct: line.platformFeePct,
            platformFeeAmount: line.platformFeeAmount,
            organizerNet: line.organizerNet,
            feePassedToBuyer: line.feePassedToBuyer,
            bookingRef: ref,
            discountCode: discount?.code ?? null,
            ticketProtection: b.ticketProtection ?? false,
            paidVia: b.paidVia,
            paypalOrderId: b.paidVia === "paypal" ? b.paypalOrderId : null,
            paypalCaptureId: paypalCaptureId,
            razorpayOrderId: b.paidVia === "razorpay" ? b.razorpayOrderId : null,
            razorpayPaymentId: razorpayPaymentId,
            venueId: line.venueId,
            title: line.title,
            eventDate: line.eventDate,
            eventTime: line.eventTime,
            eventTimeTo: line.eventTimeTo,
          },
        });
      }

      if (discount) {
        await tx.discountCode.update({
          where: { festivalId_code: { festivalId: b.festivalId, code: discount.code } },
          data: { currentUses: { increment: 1 } },
        });
      }

      const totalQuantity = lines.reduce((sum, l) => sum + l.quantity, 0);

      // Real revenue for the organizer — net of the BoxOfficeZone ticket fee
      // — pays down any outstanding "Pay Later" wallet debt first, before
      // anything else.
      const bookingNet = lines.reduce((sum, l) => sum + l.organizerNet, 0);
      if (bookingNet > 0) await settleOrganizerDebtFromRevenue(tx, festival.organizerId, Math.round(bookingNet * usdRate * 100) / 100);

      await createNotification(tx, {
        userId: festival.organizerId,
        source: "System",
        title: "New Ticket Sale",
        body: `${totalQuantity} ticket(s) sold for ${festival.name} — booking ${ref}.`,
        audience: "organizer",
        category: "ticket_sales",
      });

      await logActivity(tx, {
        action: "ticket.purchase",
        actor: { id: null, role: "user", name: b.buyerName, email: b.buyerEmail },
        entityType: "TicketOrder",
        entityId: ref,
        summary: `${b.buyerName} purchased ${totalQuantity} ticket(s) for ${festival.name} (${ref}).`,
        metadata: { bookingRef: ref, festivalId: festival.id, totalQuantity, lines: lines.map((l) => ({ ticketTypeId: l.ticketTypeId, quantity: l.quantity })) },
        request: reqMeta,
      });

      return { bookingRef: ref, discountRedeemed: discount, festivalName: festival.name, organizerId: festival.organizerId };
    });

    try {
      await sendBookingConfirmationEmail(bookingRef, b.festivalId);
    } catch (emailErr) {
      console.error("Failed to send booking confirmation email:", emailErr);
    }

    if (discountRedeemed) {
      const organizer = await prisma.user.findUnique({ where: { id: organizerId }, select: { id: true, name: true, email: true } });
      if (organizer) {
        notifyDiscountCodeRedeemed({
          organizer,
          code: discountRedeemed.code,
          type: discountRedeemed.type,
          value: discountRedeemed.value,
          isWaiver: discountRedeemed.isWaiver,
          redeemerName: b.buyerName,
          context: `${b.tickets.reduce((sum, t) => sum + t.quantity, 0)} ticket(s) for ${festivalName}`,
          festivalName,
        }).catch((err) => console.error("[tickets/purchase] discount code notification failed:", err));
      }
    }

    return confirmation({ bookingRef, amount: prior?.amount ?? 0, currency: checkoutCurrency, exchangeRate: checkoutRate }, 201);
  } catch (err) {
    if (err instanceof PurchaseError || err instanceof TicketPricingError || (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002")) {
      const saved = await prisma.ticketCheckout.findUnique({ where: { gateway_orderId } });
      if (saved?.bookingRef && saved.cartHash === hash) return confirmation(saved);
      if (err instanceof PurchaseError || err instanceof TicketPricingError)
        return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
      return conflict();
    }
    throw err;
  }
}
