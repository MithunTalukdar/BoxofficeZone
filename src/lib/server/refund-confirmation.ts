import { prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { ticketRefundConfirmationEmail, submissionRefundConfirmationEmail, organizerBroadcastEmail, adminAlertEmail, EMAIL_REASON } from "@/lib/email-templates";
import { getFestivalEmailBranding } from "@/lib/server/festival-email-branding";
import { isNotificationCategoryEnabledForEmail, resolveNotificationEmail } from "@/lib/notification-preferences";
import { getSiteUrl } from "@/lib/site-url";
import { substituteVariables } from "@/lib/server/broadcast-email";
import { formatMoney } from "@/lib/currency";
import { formatDate, formatTimeRange } from "@/lib/ticket-mapper";

export async function sendTicketRefundConfirmationEmail(params: {
  order: {
    id: string;
    festivalId: string;
    ticketTypeId: string;
    buyerName: string;
    buyerEmail: string;
    bookingRef: string;
    source: string;
    paymentMethod: string | null;
    currency: string;
    unitPrice: number;
    ticketProtection?: boolean;
  };
  cancelledQty: number;
  remainingQty: number;
  refundAmount: number;
  // "Wallet" | "Original Payment Method" | "Manual (Organizer)" | "Marked by Organizer" | null
  refundMethod: string | null;
  // "cancellation" = the buyer's own cancellation request was approved; "refund" = the organizer
  // refunded it directly. Picks which Ticket Email Setup template applies to a full refund.
  kind?: "cancellation" | "refund";
}) {
  const { order, cancelledQty, remainingQty, refundAmount, refundMethod, kind = "refund" } = params;
  if (cancelledQty <= 0) return;
  // A registered buyer can opt out of ticket mail ("Ticket Purchases") from their
  // creator dashboard; guests (no account) always get it. Same rule as the booking confirmation.
  if (!(await isNotificationCategoryEnabledForEmail(prisma, order.buyerEmail, "creator", "tickets"))) return;
  const recipientEmail = await resolveNotificationEmail(prisma, order.buyerEmail, "creator");

  const [ticketType, festival, schedule] = await Promise.all([
    prisma.ticketType.findUnique({ where: { id: order.ticketTypeId }, select: { name: true, date: true, time: true } }),
    prisma.festival.findUnique({ where: { id: order.festivalId }, select: { name: true, slug: true, organizerId: true, location: true } }),
    // Where/when the cancelled ticket was for — shown in the email so the buyer knows which one it was.
    prisma.ticketOrder.findUnique({
      where: { id: order.id },
      select: { eventDate: true, eventTime: true, eventTimeTo: true, venue: { select: { name: true } } },
    }),
  ]);
  if (!ticketType || !festival) return;

  const rawDate = schedule?.eventDate ?? ticketType.date;
  const rawTime = schedule?.eventTime ?? ticketType.time;
  const siteUrl = getSiteUrl();
  const cancelledDateLabel = new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  const defaultSubject = remainingQty > 0
    ? `Partial Refund Confirmed — ${festival.name} (${order.bookingRef})`
    : `Booking Cancelled — ${festival.name} (${order.bookingRef})`;

  // Ticket Email Setup's "Refunded" template — when the organizer has saved
  // one with autoSend on, it replaces the stock refund copy below.
  // Partial -> "Partially Refunded"; fully cancelled by the buyer -> "Cancelled"; otherwise "Refunded".
  const templateStatus = remainingQty > 0 ? "Partially Refunded" : kind === "cancellation" ? "Cancelled" : "Refunded";
  const customTemplate = await prisma.ticketEmailTemplate.findUnique({
    where: { organizerId_status: { organizerId: festival.organizerId, status: templateStatus } },
  });

  let subject: string;
  let html: string;
  if (customTemplate?.autoSend) {
    const vars = {
      "[Attendee Name]": order.buyerName,
      "[Ticket Type]": ticketType.name,
      "[Order ID]": order.bookingRef,
      "[Festival Name]": festival.name,
      "[Event Date]": rawDate ? formatDate(rawDate) : "General admission",
      "[Event Time]": formatTimeRange(rawTime, schedule?.eventTimeTo ?? null) || "See ticket",
      "[Venue]": schedule?.venue?.name || festival.location || "See ticket",
      "[Amount]": formatMoney(refundAmount, order.currency),
    };
    subject = substituteVariables(customTemplate.subject, vars);
    const branding = await getFestivalEmailBranding(order.festivalId);
    html = organizerBroadcastEmail({ festivalName: festival.name, bodyHtml: substituteVariables(customTemplate.bodyHtml, vars, "html"), footerReason: EMAIL_REASON.ticket, ...branding });
  } else {
    subject = defaultSubject;
    html = ticketRefundConfirmationEmail({
      buyerName: order.buyerName,
      festivalName: festival.name,
      ticketTypeName: ticketType.name,
      bookingRef: order.bookingRef,
      venue: schedule?.venue?.name ?? null,
      date: rawDate ? formatDate(rawDate) : null,
      time: formatTimeRange(rawTime, schedule?.eventTimeTo ?? null) || null,
      cancelledQty,
      remainingQty,
      originalQty: cancelledQty + remainingQty,
      refundAmount,
      fullAmount: Math.round(order.unitPrice * cancelledQty * 100) / 100,
      currency: order.currency,
      isManualSource: order.source === "manual",
      ticketProtection: order.ticketProtection,
      paymentMethod: order.paymentMethod,
      refundMethod,
      cancelledDateLabel,
      manageUrl: remainingQty > 0 ? `${siteUrl}/festivals/${festival.slug}/ticket/${order.id}` : undefined,
    });
  }

  await sendEmail({ to: recipientEmail, subject, html });
}

// Tells the buyer their cancellation request was declined — by the organizer
// (first stage) or by admin (final stage). Same "Ticket Purchases" gating as the
// other ticket mails.
export async function sendTicketCancellationDeclinedEmail(params: { orderId: string; by: "organizer" | "admin"; note?: string | null }) {
  const order = await prisma.ticketOrder.findUnique({
    where: { id: params.orderId },
    include: { ticketType: { select: { name: true } }, festival: { select: { name: true, slug: true } } },
  });
  if (!order) return;
  if (!(await isNotificationCategoryEnabledForEmail(prisma, order.buyerEmail, "creator", "tickets"))) return;
  const to = await resolveNotificationEmail(prisma, order.buyerEmail, "creator");

  const title = "Cancellation Request Declined";
  const who = params.by === "admin" ? "BoxOfficeZone" : `the ${order.festival.name} organizer`;
  const body = `Your request to cancel your "${order.ticketType.name}" ticket(s) for ${order.festival.name} (booking ${order.bookingRef}) was declined by ${who}${params.note ? `: "${params.note}"` : "."} Your tickets stay confirmed and no refund was issued.`;
  await sendEmail({
    to,
    subject: `${title} — ${order.festival.name} (${order.bookingRef})`,
    html: adminAlertEmail({ title, body, linkUrl: `${getSiteUrl()}/festivals/${order.festival.slug}/ticket/${order.id}` }),
  });
}

export async function sendSubmissionRefundConfirmationEmail(params: {
  creatorEmail: string;
  creatorName: string;
  festivalName: string;
  projectTitle: string;
  trackingLabel: string;
  refundAmount: number;
  fullAmount: number;
  currency: string;
  // "wallet" | the submission's paidVia gateway ("razorpay" | "paypal")
  refundMethod: string | null;
}) {
  const { creatorEmail, refundAmount, ...rest } = params;
  if (refundAmount <= 0) return;
  if (!(await isNotificationCategoryEnabledForEmail(prisma, creatorEmail, "creator", "submission_status"))) return;
  const recipientEmail = await resolveNotificationEmail(prisma, creatorEmail, "creator");

  const refundedDateLabel = new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

  const html = submissionRefundConfirmationEmail({ ...rest, refundAmount, refundedDateLabel });

  await sendEmail({
    to: recipientEmail,
    subject: `Submission Refunded — ${params.festivalName} (${params.trackingLabel})`,
    html,
  });
}
