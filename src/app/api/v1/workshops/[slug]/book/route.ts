import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import {
  calculateWorkshopFees,
  roundMoney,
} from "@/lib/workshops/constants";
import {
  generateWorkshopQrCode,
  generateWorkshopTicketCode,
  getSessionUser,
} from "@/lib/workshops/server";
import { verifyWorkshopEmailProof } from "@/lib/workshops/email-proof";
import { workshopBookingSchema } from "@/lib/workshops/validation";
import { sendEmail } from "@/lib/email";
import { workshopBookingConfirmedEmail } from "@/lib/email-templates";
import { getSiteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

export async function POST(req: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const user = await getSessionUser();
  const parsed = workshopBookingSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: parsed.error.issues[0]?.message || "Invalid booking details." } },
      { status: 400, headers: NO_STORE }
    );
  }
  const d = parsed.data;
  const emailLower = d.attendeeEmail.toLowerCase();
  const isEmailVerified =
    (user?.email && user.email.toLowerCase() === emailLower) ||
    (await verifyWorkshopEmailProof(emailLower, d.emailProof));

  const result = await prisma.$transaction(async (tx) => {
    const workshop = await tx.workshop.findUnique({
      where: { slug },
      include: { provider: { select: { displayName: true } } },
    });
    if (!workshop) return { status: 404, error: { code: "NOT_FOUND", message: "Workshop not found." } };
    if (workshop.status !== "booking_open" && workshop.status !== "published") {
      return { status: 409, error: { code: "BOOKING_CLOSED", message: "Booking is not currently open for this workshop." } };
    }
    const now = new Date();
    if (workshop.registrationCloseAt && workshop.registrationCloseAt <= now) {
      return { status: 409, error: { code: "REGISTRATION_CLOSED", message: "Registration closing date has passed." } };
    }

    // Serialize seat claims per ticket tier inside PostgreSQL.
    const lockedRows = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM "workshop_ticket_type" WHERE id = ${d.ticketTypeId} AND "workshopId" = ${workshop.id} FOR UPDATE
    `;
    if (lockedRows.length === 0) {
      return { status: 404, error: { code: "TICKET_NOT_FOUND", message: "Selected ticket type not found." } };
    }
    const ticketType = await tx.workshopTicketType.findUniqueOrThrow({ where: { id: d.ticketTypeId } });
    if (ticketType.saleStartAt && ticketType.saleStartAt > now) {
      return { status: 409, error: { code: "SALE_NOT_STARTED", message: "Ticket sales have not opened yet." } };
    }
    if (ticketType.saleEndAt && ticketType.saleEndAt < now) {
      return { status: 409, error: { code: "SALE_ENDED", message: "Sales for this ticket tier have ended." } };
    }
    if (d.seats > ticketType.maxPerBooking) {
      return { status: 400, error: { code: "MAX_PER_BOOKING", message: `Maximum ${ticketType.maxPerBooking} seats per booking.` } };
    }

    // Duplicate booking check for free/single registration.
    const existingDup = await tx.workshopBooking.findFirst({
      where: {
        workshopId: workshop.id,
        attendeeEmail: emailLower,
        status: { in: ["confirmed", "pending_payment"] },
      },
      select: { id: true, ticketCode: true },
    });
    if (existingDup) {
      return {
        status: 409,
        error: {
          code: "DUPLICATE_BOOKING",
          message: `An active booking (${existingDup.ticketCode}) already exists for this email.`,
        },
      };
    }

    const soldAgg = await tx.workshopBooking.aggregate({
      where: {
        ticketTypeId: ticketType.id,
        status: { in: ["confirmed", "pending_payment"] },
      },
      _sum: { seats: true },
    });
    const usedSeats = soldAgg._sum.seats ?? 0;
    if (usedSeats + d.seats > ticketType.capacity) {
      return {
        status: 409,
        error: {
          code: "SOLD_OUT",
          message: `Only ${Math.max(0, ticketType.capacity - usedSeats)} seat(s) left. Join the waitlist if sold out.`,
        },
      };
    }

    const unitPrice = Number(ticketType.price);
    const rawSubtotal = roundMoney(unitPrice * d.seats);
    let discountAmount = 0;
    let appliedCode: string | null = null;

    if (d.discountCode) {
      const codeUpper = d.discountCode.trim().toUpperCase();
      const discount = await tx.workshopDiscountCode.findUnique({
        where: { workshopId_code: { workshopId: workshop.id, code: codeUpper } },
      });
      if (!discount || !discount.isActive || (discount.expiresAt && discount.expiresAt < now)) {
        return { status: 400, error: { code: "INVALID_CODE", message: "Discount code is invalid or expired." } };
      }
      if (discount.maxUses !== null && discount.currentUses >= discount.maxUses) {
        return { status: 400, error: { code: "CODE_EXHAUSTED", message: "Discount code usage limit reached." } };
      }
      discountAmount =
        discount.type === "percentage"
          ? roundMoney((rawSubtotal * Math.min(100, Number(discount.value))) / 100)
          : roundMoney(Math.min(rawSubtotal, Number(discount.value)));
      appliedCode = codeUpper;
      await tx.workshopDiscountCode.update({
        where: { id: discount.id },
        data: { currentUses: { increment: 1 } },
      });
    }

    const fees = calculateWorkshopFees({
      subtotal: rawSubtotal,
      discountAmount,
      freeCommissionPct: Number(workshop.freeCommissionPct),
      paidCommissionPct: Number(workshop.paidCommissionPct),
      processingFeePct: Number(workshop.processingFeePct),
      processingFeeFixed: Number(workshop.processingFeeFixed),
    });

    const isFree = fees.totalAmount <= 0;
    const ticketCode = generateWorkshopTicketCode();
    const attendeeRows =
      d.groupMembers && d.groupMembers.length > 0
        ? d.groupMembers.slice(0, d.seats).map((m) => ({
            workshopId: workshop.id,
            fullName: m.fullName,
            email: m.email.toLowerCase(),
            phone: m.phone ?? null,
            qrCode: generateWorkshopQrCode(),
          }))
        : Array.from({ length: d.seats }, (_, idx) => ({
            workshopId: workshop.id,
            fullName: idx === 0 ? d.attendeeName : `${d.attendeeName} (Guest ${idx + 1})`,
            email: emailLower,
            phone: d.attendeePhone ?? null,
            qrCode: generateWorkshopQrCode(),
          }));

    const booking = await tx.workshopBooking.create({
      data: {
        ticketCode,
        workshopId: workshop.id,
        ticketTypeId: ticketType.id,
        userId: user?.id ?? null,
        attendeeName: d.attendeeName,
        attendeeEmail: emailLower,
        attendeePhone: d.attendeePhone ?? null,
        country: d.country,
        city: d.city,
        seats: d.seats,
        isGroupBooking: d.seats > 1 || ticketType.isGroupTier,
        additionalAnswersJson: JSON.stringify(d.additionalAnswers),
        discountCode: appliedCode,
        unitPrice,
        subtotal: fees.subtotal,
        discountAmount: fees.discountAmount,
        platformCommission: fees.platformCommission,
        processingFee: fees.processingFee,
        netProviderAmount: fees.netProviderAmount,
        totalAmount: fees.totalAmount,
        currency: ticketType.currency,
        // Paid bookings remain pending_payment until live PayPal/Razorpay sandbox capture runs.
        status: isFree ? "confirmed" : "pending_payment",
        paymentStatus: isFree ? "free" : "awaiting_gateway",
        emailVerified: Boolean(isEmailVerified),
        attendees: { create: attendeeRows },
      },
      include: { attendees: { select: { id: true, fullName: true, email: true, qrCode: true } } },
    });

    return {
      status: 201,
      notifyFree: isFree
        ? {
            to: emailLower,
            attendeeName: d.attendeeName,
            workshopTitle: workshop.title,
            providerName: workshop.provider?.displayName || "BoxOfficeZone Workshop Provider",
            ticketCode: booking.ticketCode,
            dateLabel: workshop.startAt
              ? `${workshop.startAt.toISOString().slice(0, 16).replace("T", " ")} UTC (${workshop.timezone})`
              : "TBA",
            mode: workshop.mode,
            venueOrNote: workshop.venueName || workshop.meetingLink || "Details provided by host",
            seats: booking.seats,
            totalLabel: "Free",
            workshopUrl: `${getSiteUrl()}/workshops/${encodeURIComponent(workshop.slug)}`,
            qrCodes: booking.attendees.map((a) => a.qrCode),
          }
        : null,
      data: {
        id: booking.id,
        ticketCode: booking.ticketCode,
        status: booking.status,
        paymentStatus: booking.paymentStatus,
        requiresPayment: !isFree,
        message: isFree
          ? "Booking confirmed! Save your unique ticket ID and QR code."
          : "Seat reserved as pending payment. Live online payment capture completes once PayPal/Razorpay keys are configured.",
        subtotal: Number(booking.subtotal),
        discountAmount: Number(booking.discountAmount),
        totalAmount: Number(booking.totalAmount),
        platformCommission: Number(booking.platformCommission),
        processingFee: Number(booking.processingFee),
        currency: booking.currency,
        seats: booking.seats,
        attendees: booking.attendees,
      },
    };
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: result.status, headers: NO_STORE });
  }
  if (result.notifyFree) {
    const info = result.notifyFree;
    void sendEmail({
      to: info.to,
      subject: `Workshop Confirmed — ${info.workshopTitle} (${info.ticketCode})`,
      html: workshopBookingConfirmedEmail(info),
    }).catch((err) => console.error("[workshop-book] confirmation email failed:", err));
  }
  return NextResponse.json({ data: result.data }, { status: 201, headers: NO_STORE });
}
