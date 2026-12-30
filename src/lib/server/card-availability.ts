import type { PrismaClient } from "@/generated/prisma/client";

// Enrich only the database rows about to be mapped. No order or buyer data is serialized.
export async function applyTicketAvailability(
  db: PrismaClient,
  festivals: { id: string; hasTickets: boolean }[],
  now = new Date(),
) {
  const ids = [...new Set(festivals.filter((festival) => festival.hasTickets).map((festival) => festival.id))];
  if (!ids.length) return;
  const types = await db.ticketType.findMany({
    where: {
      festivalId: { in: ids }, archived: false, quantity: { gt: 0 },
      AND: [
        { OR: [{ salesStart: null }, { salesStart: { lte: now } }] },
        { OR: [{ salesEnd: null }, { salesEnd: { gte: now } }] },
      ],
    },
    select: { id: true, festivalId: true, quantity: true, date: true, time: true,
      venueDates: { select: { date: true, time: true } } },
  });
  const scheduled = types.filter((type) =>
    (type.venueDates.length ? type.venueDates : [type]).some((slot) => slot.date && slot.time));
  const orders = scheduled.length ? await db.ticketOrder.groupBy({
    by: ["ticketTypeId"],
    where: { ticketTypeId: { in: scheduled.map((type) => type.id) }, status: { not: "Refunded" } },
    _sum: { quantity: true, refundedQuantity: true },
  }) : [];
  const sold = new Map(orders.map((row) => [row.ticketTypeId, (row._sum.quantity ?? 0) - (row._sum.refundedQuantity ?? 0)]));
  const holds = scheduled.length ? await db.ticketHold.groupBy({
    by: ["ticketTypeId"],
    where: { ticketTypeId: { in: scheduled.map(type => type.id) }, expiresAt: { gt: now } },
    _sum: { quantity: true },
  }) : [];
  for (const row of holds) sold.set(row.ticketTypeId, (sold.get(row.ticketTypeId) ?? 0) + (row._sum.quantity ?? 0));
  const available = new Set(scheduled.filter((type) => type.quantity > (sold.get(type.id) ?? 0)).map((type) => type.festivalId));
  for (const festival of festivals) festival.hasTickets = available.has(festival.id);
}
