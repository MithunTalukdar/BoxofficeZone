import { prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { isNotificationCategoryEnabledForEmail, resolveNotificationEmail } from "@/lib/notification-preferences";
import { ticketBookingConfirmationEmail, organizerBroadcastEmail, EMAIL_REASON } from "@/lib/email-templates";
import { getFestivalEmailBranding } from "@/lib/server/festival-email-branding";
import { buildTicketInvoicePdf } from "@/lib/server/ticket-invoice-pdf";
import { buildAdmissionTicketPdf, ticketPriceLabel } from "@/lib/server/ticket-admission-pdf";
import { getSiteUrl } from "@/lib/site-url";
import { formatDate, formatTimeRange } from "@/lib/ticket-mapper";
import { getProtectionFeeConfig, computeProtectionFee } from "@/lib/server/protection-fee";
import { substituteVariables } from "@/lib/server/broadcast-email";
import { formatMoney } from "@/lib/currency";

export function formatEventDate(start: Date | null, end: Date | null, fromTime: string | null, toTime: string | null, timezone: string | null) {
  const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  if (!start) return "";
  const dateLabel = end && end.getTime() !== start.getTime() ? `${fmt(start)} - ${fmt(end)}` : fmt(start);
  const timeLabel = fromTime && toTime ? ` · ${fromTime} – ${toTime}${timezone ? ` (${timezone})` : ""}` : "";
  return `${dateLabel}${timeLabel}`;
}

// The printable admission ticket for one order (festival + BoxOfficeZone
// branding, attendee, ticket type, price, entry count, date/time/venue, ticket
// ID — no barcode). Shared by the booking-confirmation email and the
// organizer's "Tickets" download so both always produce the same ticket.
export async function buildAdmissionTicketForOrder(
  order: {
    bookingRef: string;
    buyerName: string;
    buyerEmail: string;
    quantity: number;
    total: unknown;
    discountAmount: unknown;
    currency: string;
    eventDate: string | null;
    eventTime: string | null;
    eventTimeTo: string | null;
    createdAt: Date;
    ticketType: { name: string; date: string | null; time: string | null };
    venue: { name: string } | null;
  },
  festival: {
    name: string;
    logo: string | null;
    eventStartDate: Date | null;
    eventEndDate: Date | null;
    fromTime: string | null;
    toTime: string | null;
    timezone: string | null;
  },
): Promise<Buffer> {
  const rawDate = order.eventDate ?? order.ticketType.date;
  const rawTime = order.eventTime ?? order.ticketType.time;
  const paid = Math.max(0, Number(order.total) - Number(order.discountAmount));
  return buildAdmissionTicketPdf({
    festivalName: festival.name,
    festivalLogo: festival.logo,
    festivalDateLabel: formatEventDate(festival.eventStartDate, festival.eventEndDate, festival.fromTime, festival.toTime, festival.timezone) || null,
    ticketId: order.bookingRef,
    attendeeName: order.buyerName,
    attendeeEmail: order.buyerEmail,
    ticketType: order.ticketType.name,
    quantity: order.quantity,
    priceLabel: ticketPriceLabel(paid, order.currency),
    venue: order.venue?.name ?? null,
    date: rawDate ? formatDate(rawDate) : null,
    time: formatTimeRange(rawTime, order.eventTimeTo) || null,
    orderedOnLabel: order.createdAt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
  });
}

// Shared by the purchase-confirmation email and the on-demand invoice
// download (GET /api/v1/tickets/[id]/invoice) so both always produce an
// identical PDF for the same booking.
export async function buildInvoiceForBooking(bookingRef: string, festivalId: string) {
  const [orders, festival] = await Promise.all([
    prisma.ticketOrder.findMany({ where: { bookingRef, festivalId }, include: { ticketType: true, venue: true } }),
    prisma.festival.findUnique({ where: { id: festivalId } }),
  ]);
  if (orders.length === 0 || !festival) return null;

  const buyer = orders[0];
  const basePrice = orders.reduce((sum, o) => sum + Number(o.total), 0);

  let discountInfo: { code: string; amount: number } | undefined;
  const discountCode = orders.find((o) => o.discountCode)?.discountCode;
  if (discountCode) {
    const dc = await prisma.discountCode.findUnique({ where: { festivalId_code: { festivalId, code: discountCode } } });
    if (dc) {
      const amount = dc.type === "percentage" ? Math.round((basePrice * Number(dc.value)) / 100 * 100) / 100 : Number(dc.value);
      discountInfo = { code: dc.code, amount };
    }
  }

  const ticketProtection = orders.some((o) => o.ticketProtection);
  const { ticketProtectionPct } = await getProtectionFeeConfig(prisma);
  const protectionFee = ticketProtection ? computeProtectionFee(basePrice, ticketProtectionPct) : 0;
  const totalPaid = basePrice - (discountInfo?.amount ?? 0) + protectionFee;

  const siteUrl = getSiteUrl();
  const purchaseDateLabel = new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  const festivalWideDateLabel = formatEventDate(festival.eventStartDate, festival.eventEndDate, festival.fromTime, festival.toTime, festival.timezone);

  const scheduleFor = (o: (typeof orders)[number]) => {
    const rawDate = o.eventDate ?? o.ticketType.date;
    const rawTime = o.eventTime ?? o.ticketType.time;
    return {
      venueName: o.venue?.name ?? null,
      sessionTitle: o.title ?? null,
      eventDate: rawDate ? formatDate(rawDate) : null,
      eventTime: formatTimeRange(rawTime, o.eventTimeTo) || null,
    };
  };

  // Prefer the specific venue/date/time actually booked over the festival's
  // overall date range — but only when every line in this booking shares the
  // same slot; a mixed multi-slot booking falls back to the festival-wide
  // label since there's no single date to show at the top.
  const schedules = orders.map(scheduleFor);
  const firstSchedule = schedules[0];
  const sameSlot = schedules.every(
    (s) => s.venueName === firstSchedule.venueName && s.eventDate === firstSchedule.eventDate && s.eventTime === firstSchedule.eventTime,
  );
  const bookedDateLabel = sameSlot && (firstSchedule.eventDate || firstSchedule.eventTime)
    ? [firstSchedule.sessionTitle, firstSchedule.eventDate, firstSchedule.eventTime].filter(Boolean).join(" · ")
    : null;
  const eventDateLabel = bookedDateLabel ?? festivalWideDateLabel;
  const headerLocation =
    sameSlot && firstSchedule.venueName
      ? [firstSchedule.venueName, festival.location].filter(Boolean).join(", ")
      : festival.location ?? "";

  const invoiceLines = orders.map((o) => ({
    name: o.ticketType.name,
    quantity: o.quantity,
    unitPrice: Number(o.unitPrice),
    subtotal: Number(o.total),
    ...scheduleFor(o),
  }));

  const pdfBuffer = buildTicketInvoicePdf({
    festivalName: festival.name,
    festivalLocation: headerLocation,
    eventDateLabel,
    bookingRef,
    buyerName: buyer.buyerName,
    buyerEmail: buyer.buyerEmail,
    buyerPhone: buyer.buyerPhone ?? undefined,
    purchaseDateLabel,
    lines: invoiceLines,
    discount: discountInfo,
    ticketProtectionFee: protectionFee || undefined,
    totalPaid,
    currency: buyer.currency,
  });

  return { pdfBuffer, festival, buyer, orders, headerLocation, eventDateLabel, purchaseDateLabel, discountInfo, protectionFee, totalPaid, siteUrl, scheduleFor };
}

export async function sendBookingConfirmationEmail(bookingRef: string, festivalId: string) {
  const invoice = await buildInvoiceForBooking(bookingRef, festivalId);
  if (!invoice) return;
  const { pdfBuffer, festival, buyer, orders, headerLocation, eventDateLabel, purchaseDateLabel, discountInfo, protectionFee, totalPaid, siteUrl, scheduleFor } = invoice;

  // A registered buyer can opt out of ticket-purchase mail from their creator
  // dashboard; guests (no matching account) always get the receipt.
  if (!(await isNotificationCategoryEnabledForEmail(prisma, buyer.buyerEmail, "creator", "tickets"))) return;
  const recipientEmail = await resolveNotificationEmail(prisma, buyer.buyerEmail, "creator");

  // Ticket Email Setup's "Confirmation" template — when the organizer has
  // saved one with autoSend on, it replaces the stock confirmation copy
  // below (the invoice PDF is still attached either way).
  const customTemplate = await prisma.ticketEmailTemplate.findUnique({
    where: { organizerId_status: { organizerId: festival.organizerId, status: "Confirmation" } },
  });

  let subject: string;
  let html: string;
  if (customTemplate?.autoSend) {
    const vars = {
      "[Attendee Name]": buyer.buyerName,
      "[Ticket Type]": orders.length === 1 ? orders[0].ticketType.name : `${orders.length} ticket types`,
      "[Order ID]": bookingRef,
      "[Festival Name]": festival.name,
      "[Event Date]": eventDateLabel,
      "[Event Time]": [...new Set(orders.map(o => scheduleFor(o).eventTime).filter(Boolean))].join(", ") || "See ticket",
      "[Venue]": [...new Set(orders.map(o => scheduleFor(o).venueName).filter(Boolean))].join(", ") || headerLocation || "See ticket",
      "[Amount]": formatMoney(totalPaid, buyer.currency),
    };
    subject = substituteVariables(customTemplate.subject, vars);
    const branding = await getFestivalEmailBranding(festival.id);
    html = organizerBroadcastEmail({ festivalName: festival.name, bodyHtml: substituteVariables(customTemplate.bodyHtml, vars, "html"), footerReason: EMAIL_REASON.ticket, ...branding });
  } else {
    subject = `Booking Confirmed — ${festival.name} (${bookingRef})`;
    html = ticketBookingConfirmationEmail({
      buyerName: buyer.buyerName,
      festivalName: festival.name,
      festivalLocation: headerLocation,
      eventDateLabel,
      bookingRef,
      purchaseDateLabel,
      lines: orders.map((o) => ({
        name: o.ticketType.name,
        quantity: o.quantity,
        unitPrice: Number(o.unitPrice),
        subtotal: Number(o.total),
        manageUrl: `${siteUrl}/festivals/${festival.slug}/ticket/${o.id}`,
        ...scheduleFor(o),
      })),
      discount: discountInfo,
      ticketProtectionFee: protectionFee || undefined,
      totalPaid,
      voteUrl: `${siteUrl}/festivals/${festival.slug}/vote/${bookingRef}`,
      termsUrl: `${siteUrl}/terms`,
      currency: buyer.currency,
    });
  }

  // The invoice always goes out; each ticket line also gets its own printable
  // admission ticket. A ticket that fails to render must never block the receipt.
  const attachments: { filename: string; content: Buffer }[] = [{ filename: `invoice-${bookingRef}.pdf`, content: pdfBuffer }];
  for (const [i, order] of orders.entries()) {
    try {
      attachments.push({
        filename: orders.length === 1 ? `ticket-${bookingRef}.pdf` : `ticket-${bookingRef}-${i + 1}.pdf`,
        content: await buildAdmissionTicketForOrder(order, festival),
      });
    } catch (err) {
      console.error("Failed to build admission ticket for booking confirmation:", err);
    }
  }

  await sendEmail({ to: recipientEmail, subject, html, attachments });
}
