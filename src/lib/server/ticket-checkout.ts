import { createHash } from "node:crypto";
import { z } from "zod";
import { cookies, headers } from "next/headers";
import type { Prisma } from "@/generated/prisma/client";
import { ACTIVE_ACCOUNT } from "@/lib/account-active";
import { auth, prisma } from "@/lib/auth";
import { TicketPricingError, type computeCheckoutTotals } from "./ticket-pricing";

export const ticketLines = z.array(z.object({
  ticketTypeId: z.string().min(1),
  quantity: z.number().int().min(1).max(10),
  venueId: z.string().nullable().optional(),
  date: z.string().nullable().optional(),
  time: z.string().nullable().optional(),
})).min(1).refine(rows => new Set(rows.map(row => row.ticketTypeId)).size === rows.length, "Duplicate ticket type.");

export const ticketCart = z.object({
  festivalId: z.string().min(1),
  buyerEmail: z.string().email(),
  discountCode: z.string().optional(),
  ticketProtection: z.boolean().optional(),
  checkoutCurrency: z.string().length(3).optional(),
  tickets: ticketLines,
  holdId: z.string().uuid().optional(),
});

type Cart = z.infer<typeof ticketCart>;
export function cartHash(cart: Cart) {
  const payload = [
    cart.festivalId, cart.buyerEmail.trim().toLowerCase(), cart.discountCode?.toUpperCase() ?? "",
    !!cart.ticketProtection, cart.checkoutCurrency?.toUpperCase() ?? "",
    cart.tickets.map(t => [t.ticketTypeId, t.quantity, t.venueId ?? null, t.date ?? null, t.time ?? null]),
  ];
  if (cart.holdId) payload.push(cart.holdId);
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

export async function rememberTicketOrder(gateway: "paypal" | "razorpay", orderId: string, cart: Cart,
  totals: Awaited<ReturnType<typeof computeCheckoutTotals>>) {
  await prisma.ticketCheckout.create({
    data: { gateway, orderId, cartHash: cartHash(cart), amount: totals.grandTotal,
      currency: totals.currency, exchangeRate: totals.rate },
  });
}

export const proofCookie = "boz-checkout";

export function buyerHash(email: string) {
  return createHash("sha256").update(email.trim().toLowerCase()).digest("hex");
}

export function proofKey(token: string) {
  return "checkout-verified:" + createHash("sha256").update(token).digest("hex");
}

export async function requireBuyer(email: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (session?.user) {
    const account = await prisma.user.findFirst({
      where: { id: session.user.id, ...ACTIVE_ACCOUNT },
      select: { email: true, emailVerified: true, role: true },
    });
    if (!account || account.role === "organizer" || session.session.impersonatedBy)
      throw new TicketPricingError(403, "BUYER_DENIED", "Use your personal creator account to book tickets.");
    if (account.emailVerified && buyerHash(account.email) === buyerHash(email)) return;
  }
  const token = (await cookies()).get(proofCookie)?.value;
  if (token && await prisma.verification.findFirst({
    where: { identifier: proofKey(token), value: buyerHash(email), expiresAt: { gt: new Date() } },
    select: { id: true },
  })) return;
  throw new TicketPricingError(403, "VERIFY_EMAIL", "Please verify your email before booking.");
}

// The reservation covers the selected slot and quantities. A coupon or
// protection option can still be applied before creating a gateway order.
export function reservationHash({ festivalId, buyerEmail, tickets }: Cart) {
  return cartHash({ festivalId, buyerEmail, tickets });
}

export async function verifyAvailability(cart: Cart, db: Prisma.TransactionClient = prisma, now = new Date()) {
  const ids = cart.tickets.map(t => t.ticketTypeId);
  const [types, sold, holds] = await Promise.all([
    db.ticketType.findMany({ where: { festivalId: cart.festivalId, id: { in: ids }, archived: false },
      include: { venueDates: true } }),
    db.ticketOrder.groupBy({ by: ["ticketTypeId"], where: { ticketTypeId: { in: ids }, status: { not: "Refunded" } },
      _sum: { quantity: true, refundedQuantity: true } }),
    db.ticketHold.findMany({ where: { ticketTypeId: { in: ids }, expiresAt: { gt: now } } }),
  ]);
  if (cart.holdId) {
    const hash = reservationHash(cart);
    const own = holds.filter(row => row.holdId === cart.holdId && row.cartHash === hash);
    if (own.length !== ids.length)
      throw new TicketPricingError(409, "INVALID_HOLD", "Reservation expired or changed. Please select tickets again.");
  }
  const reserved = new Map<string, number>();
  for (const row of holds) {
    if (row.holdId !== cart.holdId)
      reserved.set(row.ticketTypeId, (reserved.get(row.ticketTypeId) ?? 0) + row.quantity);
  }
  const slots = new Set<string>();
  for (const line of cart.tickets) {
    const type = types.find(t => t.id === line.ticketTypeId);
    const counts = sold.find(t => t.ticketTypeId === line.ticketTypeId)?._sum;
    if (!type || type.quantity - (reserved.get(type.id) ?? 0) - (counts?.quantity ?? 0) + (counts?.refundedQuantity ?? 0) < line.quantity) {
      throw new TicketPricingError(409, "SOLD_OUT", "Not enough tickets remaining.");
    }
    const slot = type.venueDates.length
      ? type.venueDates.find(x => x.venueId === line.venueId && x.date === line.date && x.time === (line.time || null))
      : { venueId: null, date: type.date, time: type.time };
    if (!slot || !slot.date || !slot.time) throw new TicketPricingError(400, "INVALID_SLOT", "Select a scheduled ticket.");
    slots.add(JSON.stringify([slot.venueId, slot.date, slot.time]));
  }
  if (slots.size !== 1) throw new TicketPricingError(400, "MIXED_SLOTS", "Select one venue, date and time.");
}
