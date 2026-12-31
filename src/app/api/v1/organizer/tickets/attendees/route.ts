import { randomInt } from "node:crypto";
import { ACTIVE_ACCOUNT } from "@/lib/account-active";
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";
import { sendBookingConfirmationEmail } from "@/lib/server/booking-confirmation";
import { formatTimeRange } from "@/lib/ticket-mapper";
import { formatMoney, parseCurrencyCode } from "@/lib/currency";
import { makeFestivalCurrencyConverter } from "@/lib/server/festival-currency";

function formatDate(d: Date) {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export async function GET() {
  const { organizerId, permissions, error } = await requireOrganizerAccess("attendees", "view");
  if (error) return error;

  const festival = await getOrganizerFestival(organizerId!);
  if (!festival) return NextResponse.json({ data: { attendees: [] } });

  const orders = await prisma.ticketOrder.findMany({
    where: { festivalId: festival.id },
    include: {
      ticketType: { select: { name: true, date: true, time: true, checkoutFormConfig: true } },
      venue: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  // Match buyers against registered creator accounts (by email) so the
  // organizer can jump to a known attendee's public creator profile.
  const emails = [...new Set(orders.map((o) => o.buyerEmail.toLowerCase()))];
  const creatorUsers = emails.length
    ? await prisma.user.findMany({
        where: { ...ACTIVE_ACCOUNT, email: { in: emails, mode: "insensitive" }, creatorProfile: { profileVisibility: "all" } },
        select: { email: true, creatorProfile: { select: { username: true } } },
      })
    : [];
  const creatorByEmail = new Map(
    creatorUsers.filter((u) => u.creatorProfile).map((u) => [u.email.toLowerCase(), u.creatorProfile!.username]),
  );

  // Orders with an active cancellation request may be waiting on the
  // organizer OR already forwarded to admin — TicketOrder.cancellationStatus
  // alone can't tell the two apart (it stays "Pending" through both stages,
  // see docs/refund-system-plan.md), so join in the RefundRequest status.
  const pendingOrderIds = orders.filter((o) => o.cancellationStatus === "Pending").map((o) => o.id);
  const refundRequests = pendingOrderIds.length
    ? await prisma.refundRequest.findMany({
        where: { entityType: "TicketOrder", entityId: { in: pendingOrderIds }, status: { in: ["pending_organizer", "pending_admin"] } },
        select: { entityId: true, status: true },
      })
    : [];
  const refundRequestStatusByOrderId = new Map(refundRequests.map((r) => [r.entityId, r.status as "pending_organizer" | "pending_admin"]));

  // Orders are stored in the buyer's checkout currency — show everything in the festival's own.
  const toFestival = await makeFestivalCurrencyConverter(festival.currency, orders.map((o) => o.currency));

  const attendees = orders.map((o) => {
    const creatorUsername = creatorByEmail.get(o.buyerEmail.toLowerCase()) ?? null;
    // o.quantity/o.total/o.discountAmount are always the ORIGINAL purchase
    // face value — never shrunk by a refund (see the schema comment on
    // TicketOrder.refundedQuantity). What's still active is derived here so
    // the organizer sees "what's left," not the historical original, while
    // `refundAmount` below separately shows what actually moved on a
    // refunded/partially-refunded row instead of reading it as worth $0.
    const activeQuantity = o.quantity - o.refundedQuantity;
    const netTotal = o.quantity > 0
      ? Math.max(0, (Number(o.total) - Number(o.discountAmount)) * (activeQuantity / o.quantity))
      : 0;
    // The original amount paid (after any coupon) and what is still kept once the refund went out —
    // a cancelled booking only refunds part of it (cancellation fee), so "active total" alone reads $0.
    const paidGross = Math.max(0, Number(o.total) - Number(o.discountAmount));
    const refundedSoFar = Number(o.refundAmount ?? 0);
    const keptAfterRefund = Math.max(0, Math.round((paidGross - refundedSoFar) * 100) / 100);
    return {
      id: o.id,
      bookingRef: o.bookingRef,
      buyerName: o.buyerName,
      buyerEmail: o.buyerEmail,
      buyerPhone: o.buyerPhone,
      ticketType: o.ticketType.name,
      ticketDate: o.eventDate ?? o.ticketType.date,
      ticketTime: formatTimeRange(o.eventTime ?? o.ticketType.time, o.eventTimeTo) || null,
      venueName: o.venue?.name ?? null,
      quantity: activeQuantity,
      checkedInCount: o.checkedInCount,
      unitPrice: formatMoney(toFestival(Number(o.unitPrice), o.currency), festival.currency),
      total: formatMoney(toFestival(netTotal, o.currency), festival.currency),
      discountAmount: Number(o.discountAmount) > 0 ? formatMoney(toFestival(Number(o.discountAmount), o.currency), festival.currency) : null,
      paidTotal: refundedSoFar > 0 ? formatMoney(toFestival(paidGross, o.currency), festival.currency) : null,
      keptTotal: refundedSoFar > 0 ? formatMoney(toFestival(keptAfterRefund, o.currency), festival.currency) : null,
      refundAmount: o.refundAmount ? formatMoney(toFestival(Number(o.refundAmount), o.currency), festival.currency) : null,
      currency: festival.currency,
      status: o.status,
      ticketProtection: o.ticketProtection,
      discountCode: o.discountCode,
      // A discount coupon doesn't change how the buyer paid — only how much
      // they paid. Checkout orders never set paymentMethod (see the schema
      // comment on TicketOrder.paymentMethod), so derive the real method
      // from the payment gateway actually used instead.
      paymentMethod: o.paymentMethod ?? (netTotal <= 0 ? "Free" : o.paidVia === "paypal" ? "PayPal" : o.paidVia === "stripe" ? "Stripe" : o.paidVia === "cashfree" ? "Cashfree" : o.paidVia === "razorpay" ? "Razorpay" : "Card"),
      source: o.source as "checkout" | "manual",
      customAnswers: o.customAnswers,
      formConfig: o.ticketType.checkoutFormConfig,
      isCreator: !!creatorUsername,
      creatorUsername,
      date: formatDate(o.createdAt),
      createdAt: o.createdAt.toISOString(),
      // Fully cancelled through the buyer cancellation flow (vs. a manual refund).
      cancelled: !!o.cancelledAt,
      archivedAt: o.archivedAt?.toISOString() ?? null,
      cancellationStatus: o.cancellationStatus as "Pending" | "Rejected" | null,
      cancellationRequestedQty: o.cancellationRequestedQty,
      cancellationRequestedAt: o.cancellationRequestedAt?.toISOString() ?? null,
      cancellationEstimatedRefund: o.cancellationEstimatedRefund ? formatMoney(toFestival(Number(o.cancellationEstimatedRefund), o.currency), festival.currency) : null,
      cancellationRefundMethod: o.cancellationRefundMethod,
      refundRequestStatus: refundRequestStatusByOrderId.get(o.id) ?? null,
    };
  });

  return NextResponse.json({ data: { attendees, canManage: permissions?.attendees === "manage" } });
}

const customAnswersSchema = z.object({
  address: z.string().optional(),
  gender: z.string().optional(),
  dateOfBirth: z.string().optional(),
  custom: z.record(z.string(), z.string()).optional(),
});

const createSchema = z.object({
  ticketTypeId: z.string().min(1),
  customAnswers: customAnswersSchema.nullable().optional(),
  buyerName: z.string().min(1),
  buyerEmail: z.string().email(),
  buyerPhone: z.string().optional(),
  quantity: z.number().int().min(1),
  paymentMethod: z.enum(["Cash", "Online", "Free"]),
  // Total amount collected, editable by the organizer. Defaults to
  // ticketType.price * quantity when omitted; ignored (forced to 0) for Free.
  amount: z.number().min(0).optional(),
  // The venue/date/time slot picked in the cascade, when the ticket type has
  // venue-specific scheduling (TicketVenueDate rows). Omitted/null for ticket
  // types with no venues, which fall back to the ticket type's own date/time.
  venueId: z.string().nullable().optional(),
  date: z.string().nullable().optional(),
  time: z.string().nullable().optional(),
});

function generateBookingRef() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let ref = "BZ";
  for (let i = 0; i < 6; i++) ref += chars[randomInt(chars.length)];
  return ref;
}

export async function POST(request: Request) {
  const { organizerId, session, error } = await requireOrganizerAccess("attendees", "manage");
  if (error) return error;

  const festival = await getOrganizerFestival(organizerId!);
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "No festival found for this organizer." } }, { status: 404 });
  }

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const emailInvalid = parsed.error.issues.some((i) => i.path[0] === "buyerEmail");
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: emailInvalid ? "That doesn't look like a valid email address." : "Invalid request body." } },
      { status: 400 },
    );
  }
  const b = parsed.data;


  try {
    const created = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM ticket_type WHERE id = ${b.ticketTypeId} AND "festivalId" = ${festival.id} FOR UPDATE`;
      const ticketType = await tx.ticketType.findFirst({
        where: { id: b.ticketTypeId, festivalId: festival.id, archived: false },
        include: { venueDates: true },
      });
      if (!ticketType) throw new Error("NOT_FOUND");

      let venueId: string | null = null;
      let title: string | null = null;
      let eventDate: string | null = ticketType.date;
      let eventTime: string | null = ticketType.time;
      let eventTimeTo: string | null = null;
      if (ticketType.venueDates.length > 0) {
        const slot = ticketType.venueDates.find((vd) => vd.venueId === b.venueId && vd.date === b.date && vd.time === (b.time || null));
        if (!slot) throw new Error("INVALID_SLOT");
        venueId = slot.venueId;
        title = slot.title;
        eventDate = slot.date;
        eventTime = slot.time;
        eventTimeTo = slot.timeTo;
      }

      const ordered = await tx.ticketOrder.aggregate({
        where: { ticketTypeId: b.ticketTypeId, status: { not: "Refunded" } },
        _sum: { quantity: true, refundedQuantity: true },
      });
      const held = await tx.ticketHold.aggregate({
        where: { ticketTypeId: b.ticketTypeId, expiresAt: { gt: new Date() } }, _sum: { quantity: true },
      });
      const remaining = ticketType.quantity - (held._sum.quantity ?? 0) - ((ordered._sum.quantity ?? 0) - (ordered._sum.refundedQuantity ?? 0));
      if (b.quantity > remaining) throw new Error("SOLD_OUT");

      const total = b.paymentMethod === "Free" ? 0 : Math.round((b.amount ?? Number(ticketType.price) * b.quantity) * 100) / 100;
      const unitPrice = Math.round((total / b.quantity) * 100) / 100;

      // Cash, online and complimentary counter entries are settled at the door.
      // The platform never collects or owes these proceeds.
      let bookingRef = "";
      for (let attempt = 0; attempt < 5; attempt++) {
        const candidate = generateBookingRef();
        const existing = await tx.ticketOrder.findFirst({ where: { bookingRef: candidate } });
        if (!existing) {
          bookingRef = candidate;
          break;
        }
      }
      if (!bookingRef) throw new Error("REF_GEN_FAILED");

      const order = await tx.ticketOrder.create({
        data: {
          festivalId: festival.id,
          ticketTypeId: b.ticketTypeId,
          buyerName: b.buyerName,
          buyerEmail: b.buyerEmail,
          buyerPhone: b.buyerPhone || null,
          customAnswers: b.customAnswers ?? Prisma.JsonNull,
          quantity: b.quantity,
          unitPrice,
          total,
          currency: parseCurrencyCode(festival.currency),
          platformFeePct: 0,
          platformFeeAmount: 0,
          organizerNet: total,
          feePassedToBuyer: false,
          bookingRef,
          paymentMethod: b.paymentMethod,
          source: "manual",
          venueId,
          title,
          eventDate,
          eventTime,
          eventTimeTo,
        },
      });
      await logActivity(tx, {
        action: "ticket.manual_sale",
        actor: { id: session!.user.id, role: "organizer", name: session!.user.name, email: session!.user.email },
        entityType: "TicketOrder",
        entityId: bookingRef,
        summary: `${session!.user.name} added ${b.quantity} box-office ticket(s) for ${b.buyerName} at ${festival.name} (${bookingRef}, ${b.paymentMethod}).`,
        metadata: { bookingRef, festivalId: festival.id, ticketTypeId: b.ticketTypeId, quantity: b.quantity, total, paymentMethod: b.paymentMethod },
        request: requestMeta(await headers()),
      });
      return order;
    });

    try {
      await sendBookingConfirmationEmail(created.bookingRef, festival.id);
    } catch (emailErr) {
      console.error("Failed to send Box Office confirmation email:", emailErr);
    }

    return NextResponse.json({ data: { id: created.id, bookingRef: created.bookingRef } }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "NOT_FOUND") {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "That ticket type no longer exists." } }, { status: 404 });
    }
    if (err instanceof Error && err.message === "INVALID_SLOT") {
      return NextResponse.json({ error: { code: "INVALID_SLOT", message: "Please select a valid venue and date for this ticket type." } }, { status: 400 });
    }
    if (err instanceof Error && err.message === "SOLD_OUT") {
      return NextResponse.json({ error: { code: "SOLD_OUT", message: "Not enough tickets remaining for that type." } }, { status: 409 });
    }
    throw err;
  }
}
