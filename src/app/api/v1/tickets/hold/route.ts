import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/auth";
import { buyerHash, requireBuyer, reservationHash, ticketCart, verifyAvailability } from "@/lib/server/ticket-checkout";
import { computeTicketGrandTotal, TicketPricingError } from "@/lib/server/ticket-pricing";

const selection = ticketCart.pick({ festivalId: true, buyerEmail: true, tickets: true });

export async function POST(request: Request) {
  const parsed = selection.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return NextResponse.json({ error: { code: "INVALID_CART", message: "Select valid tickets." } }, { status: 400 });
  const cart = parsed.data;
  const ids = cart.tickets.map(t => t.ticketTypeId);
  const buyer = buyerHash(cart.buyerEmail);
  const hash = reservationHash(cart);
  try {
    await requireBuyer(cart.buyerEmail);
    const data = await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM ticket_type WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE`;
      await computeTicketGrandTotal(tx, cart);
      const now = new Date();
      await tx.ticketHold.deleteMany({ where: { ticketTypeId: { in: ids }, expiresAt: { lte: now } } });
      const existing = await tx.ticketHold.findMany({ where: { buyerHash: buyer, ticketTypeId: { in: ids } } });
      const first = existing[0];
      if (first && existing.length === ids.length && existing.every(h => h.cartHash === hash && h.holdId === first.holdId)) {
        await verifyAvailability({ ...cart, holdId: first.holdId }, tx, now);
        return { holdId: first.holdId, expiresAt: first.expiresAt };
      }
      if (existing.length)
        throw new TicketPricingError(409, "ACTIVE_HOLD", "You already have a reservation. Finish it or wait for it to expire.");
      await verifyAvailability(cart, tx, now);
      const holdId = randomUUID();
      const expiresAt = new Date(now.getTime() + 600_000);
      await tx.ticketHold.createMany({ data: cart.tickets.map(({ ticketTypeId, quantity }) => ({
        holdId, ticketTypeId, quantity, buyerHash: buyer, cartHash: hash, expiresAt,
      })) });
      return { holdId, expiresAt };
    });
    return NextResponse.json({ data: { ...data, serverTime: Date.now() } });
  } catch (error) {
    if (error instanceof TicketPricingError)
      return NextResponse.json({ error: { code: error.code, message: error.message } }, { status: error.status });
    throw error;
  }
}

export async function DELETE(request: Request) {
  const parsed = ticketCart.required({ holdId: true }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });
  await prisma.ticketHold.deleteMany({ where: { holdId: parsed.data.holdId, cartHash: reservationHash(parsed.data) } });
  return new NextResponse(null, { status: 204 });
}
