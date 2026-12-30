import { ticketDiscount } from "@/lib/ticket-summary";
import { festivalDirectLinkOr } from "@/lib/server/public-festivals";
import type { PrismaClient, Prisma } from "@/generated/prisma/client";
import { isDiscountCodeUsable } from "@/lib/discount-code";
import { parseCurrencyCode, isSupportedCurrency } from "@/lib/currency";
import { getExchangeRate } from "@/lib/server/geo-currency";
import { getFestivalTicketFeePct } from "@/lib/server/ticket-fee";
import { getProtectionFeeConfig, computeProtectionFee } from "@/lib/server/protection-fee";

type DbClient = PrismaClient | Prisma.TransactionClient;

export class TicketPricingError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// Per ticket-type breakdown of the BoxOfficeZone fee, carried alongside the
// totals so the purchase route can persist it per order without recomputing.
// `face` is the pre-discount line value (unitPrice * quantity), `fee` is
// BoxOfficeZone's cut on it, `passedToBuyer` mirrors TicketType.absorbFees
// (false = absorbed by organizer, true = added on top of the buyer's total),
// `organizerNet` is what the organizer earns from that line.
export type TicketFeeLine = {
  ticketTypeId: string;
  quantity: number;
  face: number;
  feePct: number;
  fee: number;
  passedToBuyer: boolean;
  organizerNet: number;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

// Recomputes what a ticket checkout is actually worth, server-side — mirrors
// the display math in StepPayment.tsx exactly, so a PayPal/Razorpay order
// created from this total lines up with what the buyer was shown. Used both
// to price the gateway order up front and, again, to verify the captured
// amount before the booking is created (see /api/v1/tickets/purchase).
export async function computeTicketGrandTotal(
  db: DbClient,
  input: {
    festivalId: string;
    tickets: { ticketTypeId: string; quantity: number }[];
    discountCode?: string;
    ticketProtection?: boolean;
  },
) {
  const festival = await db.festival.findFirst({ where: { id: input.festivalId, OR: festivalDirectLinkOr() } });
  if (!festival || festival.approvalStatus !== "approved" || festival.suspended) {
    throw new TicketPricingError(404, "NOT_FOUND", "Festival not found.");
  }

  // Effective BoxOfficeZone ticket fee for this festival (0 for Standard-tier
  // organizers, who can't sell paid tickets anyway).
  const feePct = await getFestivalTicketFeePct(db, festival);

  let basePrice = 0;
  const feeLines: TicketFeeLine[] = [];
  for (const t of input.tickets) {
    const ticketType = await db.ticketType.findFirst({
      where: { id: t.ticketTypeId, festivalId: input.festivalId, archived: false },
    });
    if (!ticketType) throw new TicketPricingError(404, "NOT_FOUND", "One of the selected ticket types no longer exists.");

    // Sales window — checked here (before any gateway charge) as well as in
    // the purchase transaction. Unset bound = no limit on that side.
    const now = new Date();
    if (ticketType.salesStart && now < ticketType.salesStart) {
      throw new TicketPricingError(409, "NOT_ON_SALE", `"${ticketType.name}" tickets aren't on sale yet.`);
    }
    if (ticketType.salesEnd && now > ticketType.salesEnd) {
      throw new TicketPricingError(409, "SALES_CLOSED", `Ticket sales for "${ticketType.name}" have closed.`);
    }

    const face = round2(Number(ticketType.price) * t.quantity);
    basePrice += face;

    // Free tickets and 0% tiers carry no fee. `absorbFees` false = the fee is
    // added on top of the buyer's total; true = the organizer covers it.
    const lineFeePct = ticketType.type === "free" || face <= 0 ? 0 : feePct;
    const fee = round2((face * lineFeePct) / 100);
    const passedToBuyer = !ticketType.absorbFees && fee > 0;
    feeLines.push({
      ticketTypeId: ticketType.id,
      quantity: t.quantity,
      face,
      feePct: lineFeePct,
      fee,
      passedToBuyer,
      // Absorbed: the fee comes out of the organizer's face value. Passed on:
      // the buyer paid it on top, so the organizer keeps the full face value.
      organizerNet: passedToBuyer ? face : round2(face - fee),
    });
  }

  let discount = 0;
  if (input.discountCode) {
    const dc = await db.discountCode.findUnique({
      where: { festivalId_code: { festivalId: input.festivalId, code: input.discountCode.toUpperCase() } },
    });
    if (!dc || !isDiscountCodeUsable(dc, "tickets")) {
      throw new TicketPricingError(400, "INVALID_CODE", "Invalid or expired coupon code.");
    }
    discount = ticketDiscount(basePrice, Number(dc.value), dc.type !== "percentage");
  }

  // The portion of the BoxOfficeZone fee the buyer actually pays on top —
  // only the "passed on" (non-absorbed) lines.
  const platformFee = round2(feeLines.reduce((sum, l) => sum + (l.passedToBuyer ? l.fee : 0), 0));
  const { ticketProtectionPct } = await getProtectionFeeConfig(db);
  const protectionFee = computeProtectionFee(basePrice, ticketProtectionPct);
  const grandTotal = round2(basePrice - discount + platformFee + (input.ticketProtection ? protectionFee : 0));
  const currencyCode = parseCurrencyCode(festival.currency);
  return { basePrice, discount, platformFee, feePct, feeLines, protectionFee, grandTotal, currencyCode };
}

type TotalsShape = {
  basePrice: number;
  discount: number;
  platformFee: number;
  feePct: number;
  feeLines: TicketFeeLine[];
  protectionFee: number;
  grandTotal: number;
};

// Converts every amount computeTicketGrandTotal() returned from the
// festival's own currency into `targetCurrency` at `rate` (units of target
// per unit of source). `rate` of 1 (same currency, or conversion
// unavailable) is a no-op. `feePct` is a percentage, not an amount — never
// scaled.
export function convertGrandTotal<T extends TotalsShape>(totals: T, rate: number): T {
  if (rate === 1) return totals;
  const r = (n: number) => Math.round(n * rate * 100) / 100;
  return {
    ...totals,
    basePrice: r(totals.basePrice),
    discount: r(totals.discount),
    platformFee: r(totals.platformFee),
    protectionFee: r(totals.protectionFee),
    grandTotal: r(totals.grandTotal),
    feeLines: totals.feeLines.map((l) => ({
      ...l,
      face: r(l.face),
      fee: r(l.fee),
      organizerNet: r(l.organizerNet),
    })),
  };
}

// Prices a checkout in whatever currency the buyer is actually being charged
// in — computes the total in the festival's own currency (never trusted from
// the client) and, if a different `checkoutCurrency` was requested, converts
// it using a freshly-fetched exchange rate (never the client's own rate).
// Reject an unsupported currency or unavailable exchange rate before charging.
export async function computeCheckoutTotals(
  db: DbClient,
  input: {
    festivalId: string;
    tickets: { ticketTypeId: string; quantity: number }[];
    discountCode?: string;
    ticketProtection?: boolean;
  },
  checkoutCurrency?: string,
) {
  const totals = await computeTicketGrandTotal(db, input);
  const requested = checkoutCurrency?.toUpperCase();
  if (!requested || requested === totals.currencyCode) {
    return { ...totals, currency: totals.currencyCode, rate: 1 };
  }
  if (!isSupportedCurrency(requested)) throw new TicketPricingError(400, "INVALID_CURRENCY", "Unsupported checkout currency.");
  const rate = await getExchangeRate(totals.currencyCode, requested);
  if (!rate || !Number.isFinite(rate) || rate < 0) {
    throw new TicketPricingError(503, "RATE_UNAVAILABLE", "Could not confirm the exchange rate. Please retry.");
  }
  return { ...convertGrandTotal(totals, rate), currency: requested, rate };
}
