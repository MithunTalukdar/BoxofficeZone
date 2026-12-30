import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";
import { mapTicketTypesToConfig, formatTimeRange } from "@/lib/ticket-mapper";
import { formatMoney } from "@/lib/currency";
import { makeFestivalCurrencyConverter } from "@/lib/server/festival-currency";
import { getExchangeRate } from "@/lib/server/geo-currency";

function formatDate(d: Date) {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export async function GET() {
  const access = await requireOrganizerAccess("attendees", "view");
  const { organizerId, error } = access.error ? await requireOrganizerAccess("ticketing", "view") : access;
  if (error) return error;

  const festival = await getOrganizerFestival(organizerId!);
  if (!festival) return NextResponse.json({ data: { tickets: [], orders: [] } });

  const [ticketTypes, orders, venues, archivedTypes] = await Promise.all([
    prisma.ticketType.findMany({
      where: { festivalId: festival.id, archived: false },
      include: {
        holds: { where: { expiresAt: { gt: new Date() } }, select: { quantity: true } },
        orders: { select: { quantity: true, refundedQuantity: true, status: true, cancelledAt: true } },
        venueDates: { select: { venueId: true, title: true, date: true, time: true, timeTo: true } },
      },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.ticketOrder.findMany({
      where: { festivalId: festival.id },
      include: { ticketType: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.festivalVenue.findMany({
      where: { festivalId: festival.id },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, address: true, assignedDates: true },
    }),
    // Ticket types removed from sale (archived rather than deleted because they have orders).
    prisma.ticketType.findMany({
      where: { festivalId: festival.id, archived: true },
      include: { orders: { select: { quantity: true, refundedQuantity: true } } },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  const toFestival = await makeFestivalCurrencyConverter(festival.currency, orders.map((o) => o.currency));

  // Tickets have no visibility setting of their own — they follow the festival's:
  // public -> Public, draft -> Draft, anything else (private / unlisted / creator-only) -> Private.
  const ticketVisibility = festival.visibility === "public" ? "Public" : festival.visibility === "draft" ? "Draft" : "Private";
  const venueNameById = new Map(venues.map((v) => [v.id, v.name]));
  const uniq = (xs: (string | null | undefined)[]) => Array.from(new Set(xs.filter((x): x is string => !!x && x.trim() !== "")));
  const joinShort = (xs: string[]) => (xs.length <= 2 ? xs.join(", ") : `${xs.slice(0, 2).join(", ")} +${xs.length - 2} more`);

  const tickets = ticketTypes.map((t) => {
    const held = t.holds.reduce((sum, row) => sum + row.quantity, 0);
    const sold = t.orders.reduce((sum, o) => sum + (o.quantity - o.refundedQuantity), 0);
    // Tickets given back: a plain refund vs a booking the buyer cancelled (or admin cancelled).
    const refundedTickets = t.orders.reduce((sum, o) => sum + (o.cancelledAt || o.status === "Cancelled" ? 0 : o.refundedQuantity), 0);
    const cancelledTickets = t.orders.reduce(
      (sum, o) => sum + (o.cancelledAt ? o.refundedQuantity : o.status === "Cancelled" ? o.quantity : 0),
      0,
    );
    const slotTimes = uniq([
      formatTimeRange(t.time, null) || null,
      ...t.venueDates.map((vd) => formatTimeRange(vd.time, vd.timeTo) || null),
    ]);
    const slotDates = uniq([t.date, ...t.venueDates.map((vd) => vd.date)]);
    const places = uniq(t.venueDates.map((vd) => (vd.venueId ? venueNameById.get(vd.venueId) : null)));
    return {
      id: t.id,
      name: t.name,
      type: t.type,
      price: formatMoney(Number(t.price), festival.currency),
      priceValue: Number(t.price),
      quantity: t.quantity,
      sold,
      available: Math.max(0, t.quantity - sold - held),
      total: t.quantity,
      status: sold + held >= t.quantity ? "Sold Out" : "On Sale",
      date: slotDates[0] ?? "",
      time: joinShort(slotTimes),
      place: joinShort(places),
      visibility: ticketVisibility,
      refundedTickets,
      cancelledTickets,
      formConfig: t.checkoutFormConfig,
    };
  });

  const orderedQtyByType: Record<string, number> = {};
  for (const t of ticketTypes) {
    orderedQtyByType[t.id] = t.holds.reduce((sum, row) => sum + row.quantity, 0) + t.orders.reduce((sum, o) => sum + (o.quantity - o.refundedQuantity), 0);
  }
  const config = mapTicketTypesToConfig(
    ticketTypes.map((t) => ({ ...t, price: t.price.toString() })),
    orderedQtyByType,
    true, // Box Office: keep selling at the door regardless of the online sales window
  );

  const data = {
    // Everything money-shaped below is in this currency (the festival's own).
    currency: festival.currency,
    // USD → festival currency: payout figures are calculated in USD, shown in the festival's.
    // null when unavailable so clients can display USD rather than applying a fake 1:1 rate.
    usdRate: festival.currency === "USD" ? 1 : await getExchangeRate("USD", festival.currency),
    festivalName: festival.name,
    festivalLocation: festival.location ?? "",
    tickets,
    archivedTickets: archivedTypes.map((t) => ({
      id: t.id,
      name: t.name,
      price: formatMoney(Number(t.price), festival.currency),
      sold: t.orders.reduce((sum, o) => sum + (o.quantity - o.refundedQuantity), 0),
      total: t.quantity,
    })),
    venues,
    dateGroups: config.dateGroups,
    orders: (access.error ? [] : orders).map((o) => {
      // o.quantity/o.total/o.discountAmount are always the ORIGINAL purchase
      // — never shrunk by a refund (see the schema comment on
      // TicketOrder.refundedQuantity). Post-discount, still-active value is
      // derived here instead of read off the raw fields.
      const activeQty = o.quantity - o.refundedQuantity;
      const netTotal = o.quantity > 0
        ? Math.max(0, (Number(o.total) - Number(o.discountAmount)) * (activeQty / o.quantity))
        : 0;
      // Original sale after discount (before any refund) — the "gross" figure.
      const grossTotal = Math.max(0, Number(o.total) - Number(o.discountAmount));
      return {
        id: o.id,
        buyer: o.buyerName,
        email: o.buyerEmail,
        ticket: o.ticketType.name,
        qty: activeQty,
        total: formatMoney(toFestival(netTotal, o.currency), festival.currency),
        totalValue: toFestival(netTotal, o.currency),
        grossValue: toFestival(grossTotal, o.currency),
        refunded: o.refundedQuantity > 0 || o.status !== "Confirmed",
        currency: festival.currency,
        date: formatDate(o.createdAt),
        status: o.status,
      };
    }),
  };

  return NextResponse.json({ data });
}
