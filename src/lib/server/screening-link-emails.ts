import { prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { virtualScreeningLinkEmail } from "@/lib/email-templates";
import { formatDate, formatTimeRange } from "@/lib/ticket-mapper";

import { screenForBooking, type ExternalLink } from "./external-screening";
import { festivalDirectLinkOr } from "./public-festivals";

// Builds the exact showtime Date for one order, preferring the specific
// slot it booked (order.eventDate/eventTime, snapshotted from the
// TicketVenueDate chosen at checkout) over the ticket type's own date/time.
function buildShowStart(dateStr: string | null, timeStr: string | null): Date | null {
  if (!dateStr) return null;
  const datePart = dateStr.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
  if (!datePart) return null;
  const timePart = timeStr && /^\d{2}:\d{2}/.test(timeStr) ? timeStr.slice(0, 5) : "00:00";
  const start = new Date(`${datePart}T${timePart}:00`);
  return isNaN(start.getTime()) ? null : start;
}

// Every 15 minutes (see src/instrumentation.ts): for online festivals using
// an external streaming platform, sends each confirmed ticket buyer the
// organizer's access link for the exact screening date/time they bought —
// once that slot starts — picking whichever configured link is assigned to
// that date (or the first unassigned "applies to every date" link as a
// fallback). Tracked per order via screeningLinkSentAt so it only ever
// fires once per booking, same convention as the other event-lifecycle
// emails in src/lib/server/ticket-email-reminders.ts.
export async function runVirtualScreeningLinkSweep() {
  const now = new Date();

  const festivals = await prisma.festival.findMany({
    where: { OR:festivalDirectLinkOr(), hasTickets: true, isOnline: true, streamingPlatform: "external" },
    include: { eventDates: { orderBy: { sortOrder: "asc" } } },
  });

  let festivalsChecked = 0;
  let sent = 0;

  for (const festival of festivals) {
    const links = ((festival.externalStreamLinks as unknown as ExternalLink[] | null) ?? []).filter((l) => l.url?.trim());
    if (links.length === 0) continue;
    festivalsChecked++;

    const orders = await prisma.ticketOrder.findMany({
      where: { festivalId: festival.id, status: "Confirmed", screeningLinkSentAt: null },
      include: { ticketType: true },
    });
    if (orders.length === 0) continue;

    const byBookingRef = new Map<string, typeof orders>();
    for (const o of orders) {
      const list = byBookingRef.get(o.bookingRef) ?? [];
      list.push(o);
      byBookingRef.set(o.bookingRef, list);
    }

    for (const [bookingRef, lines] of byBookingRef) {
      const buyer = lines[0];
      const rawDate = buyer.eventDate ?? buyer.ticketType.date;
      const rawTime = buyer.eventTime ?? buyer.ticketType.time;
      const showStart = buildShowStart(rawDate, rawTime);
      const link=screenForBooking(links,festival.eventDates,rawDate,rawTime,now);
      const legacy=links.every(l=>!l.starts && !l.expires);
      if (legacy ? !showStart || now < showStart : !link) continue;
      const base=process.env.BETTER_AUTH_URL;
      if (!base) continue;
      const legacyIndex=festival.eventDates.findIndex(d=>d.date?.toISOString().slice(0,10)===rawDate?.slice(0,10) && (!d.timingFrom || d.timingFrom===rawTime?.slice(0,5)));
      const matchedLink = legacy ? (links.find(l=>l.dateIndexes.includes(legacyIndex))??links.find(l=>!l.dateIndexes.length))?.url
        :new URL("/festivals/"+festival.slug+"#screening",base).href;
      if (!matchedLink) continue;

      const eventDateLabel = [buyer.title, formatDate(rawDate), formatTimeRange(rawTime, buyer.eventTimeTo)].filter(Boolean).join(" · ");

      const delivered = await sendEmail({
        to: buyer.buyerEmail,
        subject: `Your streaming link for ${festival.name}`,
        html: virtualScreeningLinkEmail({
          buyerName: buyer.buyerName,
          festivalName: festival.name,
          eventDateLabel,
          bookingRef,
          ticketNames: lines.map((l) => l.ticketType.name),
          streamUrl: matchedLink,
        }),
      }).then(()=>true).catch(()=>false);
      if (!delivered) continue;

      await prisma.ticketOrder.updateMany({
        where: { id: { in: lines.map((l) => l.id) } },
        data: { screeningLinkSentAt: now },
      });
      sent++;
    }
  }

  return { festivalsChecked, sent };
}
