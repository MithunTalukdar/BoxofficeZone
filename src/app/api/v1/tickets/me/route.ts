import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { getCurrencySymbol } from "@/lib/currency";

function formatDate(d: Date) {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatTicketDate(raw: string | null): string {
  if (!raw) return "";
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
    const parsed = new Date(raw);
    if (!isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
    }
  }
  return raw;
}

function formatTicketTime(raw: string | null): string {
  if (!raw) return "";
  const m = raw.match(/^(\d{2}):(\d{2})/);
  if (!m) return raw;
  let hour = parseInt(m[1], 10);
  const period = hour >= 12 ? "PM" : "AM";
  hour = hour % 12 || 12;
  return `${hour}:${m[2]} ${period}`;
}

export async function GET() {
  // Tickets are looked up by buyer email — the ACTING creator's, so a team
  // member with Tickets access sees the creator's tickets, not their own.
  const { creator, error } = await requireCreatorAccess("tickets", "view");
  if (error) return error;

  const orders = await prisma.ticketOrder.findMany({
    where: {
      buyerEmail: { equals: creator!.email, mode: "insensitive" },
      status: { not: "Refunded" },
    },
    include: { festival: true, ticketType: true },
    orderBy: { createdAt: "desc" },
  });

  const now = new Date();

  const data = orders.map((o) => {
    const endBoundary = o.ticketType.salesEnd ?? o.festival.eventEndDate;
    const status = endBoundary && endBoundary < now ? "Expired" : "Active";
    // o.quantity/o.total are always the ORIGINAL purchase — never shrunk by a
    // refund (see the schema comment on TicketOrder.refundedQuantity) — show
    // the buyer what's still active, not the historical original.
    const activeQuantity = o.quantity - o.refundedQuantity;
    const total = o.quantity > 0 ? Number(o.total) * (activeQuantity / o.quantity) : 0;

    return {
      event: o.festival.name,
      type: o.ticketType.name,
      status,
      date: o.ticketType.date ? formatTicketDate(o.ticketType.date) : formatDate(o.createdAt),
      time: formatTicketTime(o.ticketType.time),
      venue: o.festival.location ?? "",
      price: total === 0 ? "Free" : `${getCurrencySymbol(o.currency)}${total.toFixed(0)}`,
      seat: o.bookingRef,
      free: total === 0,
      id: o.id,
    };
  });

  return NextResponse.json({ data });
}
