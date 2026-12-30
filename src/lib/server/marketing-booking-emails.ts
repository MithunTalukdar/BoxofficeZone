import type { MarketingBooking } from "@/generated/prisma/client";
import { sendEmail } from "@/lib/email";
import {
  marketingBookingReceivedEmail,
  marketingBookingApprovedEmail,
  marketingBookingRejectedEmail,
} from "@/lib/email-templates";
import { buildMarketingBookingInvoicePdf } from "@/lib/server/marketing-invoice-pdf";
import { getSiteUrl } from "@/lib/site-url";
import { createRefundRequestLink } from "@/lib/server/refund-link";

const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

function bookingsUrl(role: string) {
  const site = getSiteUrl();
  return `${site}/${role === "organizer" ? "organizer-dashboard" : "creator-dashboard"}?tab=marketing`;
}

export async function sendMarketingBookingReceivedEmail(
  booking: MarketingBooking & { service: { title: string; category: string } },
  buyer: { name: string; email: string },
) {
  const dateRangeLabel = `${fmt(booking.startDate)} – ${fmt(booking.endDate)}`;
  const upgradeAddOn = booking.requiresUpgrade ? Number(booking.upgradeAddOn ?? 0) : 0;

  const pdfBuffer = buildMarketingBookingInvoicePdf({
    bookingId: booking.id,
    buyerName: buyer.name,
    buyerEmail: buyer.email,
    serviceTitle: booking.service.title,
    serviceCategory: booking.service.category,
    tierLabel: booking.tierLabel,
    unit: booking.unit as "day" | "week" | "month",
    startDateLabel: fmt(booking.startDate),
    endDateLabel: fmt(booking.endDate),
    price: Number(booking.price),
    currency: booking.currency,
    purchaseDateLabel: fmt(booking.createdAt),
    upgrade: booking.requiresUpgrade
      ? { fromTier: booking.upgradeFromTier!, toTier: booking.upgradeToTier!, addOn: upgradeAddOn }
      : undefined,
  });

  const cancelUrl = await createRefundRequestLink("MarketingBooking", booking.id);

  await sendEmail({
    to: buyer.email,
    subject: `Booking Received — ${booking.service.title}`,
    html: marketingBookingReceivedEmail({
      buyerName: buyer.name,
      serviceTitle: booking.service.title,
      tierLabel: booking.tierLabel,
      unit: booking.unit,
      dateRangeLabel,
      price: Number(booking.price),
      currency: booking.currency,
      upgrade: booking.requiresUpgrade
        ? { fromTier: booking.upgradeFromTier!, toTier: booking.upgradeToTier!, addOn: upgradeAddOn }
        : undefined,
      bookingsUrl: bookingsUrl(booking.role),
      cancelUrl,
    }),
    attachments: [{ filename: `marketing-invoice-${booking.id}.pdf`, content: pdfBuffer }],
  }).catch((err) => console.error("[marketing-booking-emails] received email failed:", err));
}

export async function sendMarketingBookingApprovedEmail(
  booking: MarketingBooking & { service: { title: string } },
  buyer: { name: string; email: string },
) {
  await sendEmail({
    to: buyer.email,
    subject: `Booking Approved — ${booking.service.title}`,
    html: marketingBookingApprovedEmail({
      buyerName: buyer.name,
      serviceTitle: booking.service.title,
      dateRangeLabel: `${fmt(booking.startDate)} – ${fmt(booking.endDate)}`,
      bookingsUrl: bookingsUrl(booking.role),
    }),
  }).catch((err) => console.error("[marketing-booking-emails] approved email failed:", err));
}

export async function sendMarketingBookingRejectedEmail(
  booking: MarketingBooking & { service: { title: string } },
  buyer: { name: string; email: string },
  reviewNote: string | null,
) {
  await sendEmail({
    to: buyer.email,
    subject: `Booking Update — ${booking.service.title}`,
    html: marketingBookingRejectedEmail({
      buyerName: buyer.name,
      serviceTitle: booking.service.title,
      reviewNote: reviewNote ?? undefined,
      bookingsUrl: bookingsUrl(booking.role),
    }),
  }).catch((err) => console.error("[marketing-booking-emails] rejected email failed:", err));
}
