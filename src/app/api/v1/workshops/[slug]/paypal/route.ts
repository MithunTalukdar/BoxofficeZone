import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { createPayPalOrder, capturePayPalOrder, PayPalError } from "@/lib/paypal";
import { sendEmail } from "@/lib/email";
import { workshopBookingConfirmedEmail } from "@/lib/email-templates";
import { getSiteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

const bodySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create"),
    ticketCode: z.string().trim().min(4).max(40),
  }),
  z.object({
    action: z.literal("capture"),
    ticketCode: z.string().trim().min(4).max(40),
    orderId: z.string().trim().min(4).max(120),
  }),
]);

export async function POST(req: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid PayPal payment request." } }, { status: 400, headers: NO_STORE });
  }
  const d = parsed.data;
  const code = d.ticketCode.toUpperCase();

  try {
    const booking = await prisma.workshopBooking.findUnique({
      where: { ticketCode: code },
      include: {
        workshop: { include: { provider: { select: { displayName: true } } } },
        attendees: { select: { qrCode: true } },
      },
    });
    if (!booking || booking.workshop.slug !== slug) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Workshop booking not found." } }, { status: 404, headers: NO_STORE });
    }
    const amount = Number(booking.totalAmount);
    if (amount <= 0) {
      return NextResponse.json({ error: { code: "NO_PAYMENT_REQUIRED", message: "This booking is free." } }, { status: 409, headers: NO_STORE });
    }
    if (booking.paymentStatus === "paid" && booking.status === "confirmed") {
      return NextResponse.json({ data: { status: "confirmed", paymentStatus: "paid", ticketCode: booking.ticketCode } }, { headers: NO_STORE });
    }

    if (d.action === "create") {
      const { orderId } = await createPayPalOrder(amount, booking.currency, {
        referenceId: booking.ticketCode,
        description: `Workshop: ${booking.workshop.title}`,
      });
      await prisma.workshopBooking.update({
        where: { id: booking.id },
        data: { paymentRef: `paypal:${orderId}` },
      });
      return NextResponse.json({ data: { orderId, amount, currency: booking.currency } }, { headers: NO_STORE });
    }

    if (booking.paymentRef !== `paypal:${d.orderId}`) {
      return NextResponse.json({ error: { code: "ORDER_MISMATCH", message: "PayPal order does not match this booking." } }, { status: 400, headers: NO_STORE });
    }
    const capture = await capturePayPalOrder(d.orderId);
    if (capture.currency.toUpperCase() !== booking.currency.toUpperCase() || Math.abs(capture.amount - amount) > 0.01) {
      return NextResponse.json({ error: { code: "AMOUNT_MISMATCH", message: "Captured amount does not match booking total." } }, { status: 402, headers: NO_STORE });
    }

    const updated = await prisma.workshopBooking.updateMany({
      where: { id: booking.id, status: "pending_payment" },
      data: {
        status: "confirmed",
        paymentStatus: "paid",
        paymentRef: `paypal:${d.orderId}:${capture.captureId}`,
      },
    });
    if (updated.count === 1) {
      const ws = booking.workshop;
      await sendEmail({
        to: booking.attendeeEmail,
        subject: `Workshop Confirmed — ${ws.title} (${booking.ticketCode})`,
        html: workshopBookingConfirmedEmail({
          attendeeName: booking.attendeeName,
          workshopTitle: ws.title,
          providerName: ws.provider.displayName,
          ticketCode: booking.ticketCode,
          dateLabel: ws.startAt ? `${ws.startAt.toISOString().slice(0, 16).replace("T", " ")} UTC (${ws.timezone})` : "TBA",
          mode: ws.mode,
          venueOrNote: ws.venueName || ws.meetingLink || "Details provided by host",
          seats: booking.seats,
          totalLabel: `${booking.currency} ${amount.toFixed(2)}`,
          workshopUrl: `${getSiteUrl()}/workshops/${encodeURIComponent(ws.slug)}`,
          qrCodes: booking.attendees.map((a) => a.qrCode),
        }),
      }).catch((err) => console.error("[workshop-paypal] confirmation email failed:", err));
    }

    return NextResponse.json(
      { data: { status: "confirmed", paymentStatus: "paid", ticketCode: booking.ticketCode, captureId: capture.captureId } },
      { headers: NO_STORE },
    );
  } catch (err) {
    if (err instanceof PayPalError) {
      return NextResponse.json({ error: { code: "PAYPAL_ERROR", message: err.message } }, { status: err.status, headers: NO_STORE });
    }
    return NextResponse.json({ error: { code: "SERVER_ERROR", message: "Could not process PayPal payment." } }, { status: 500, headers: NO_STORE });
  }
}
