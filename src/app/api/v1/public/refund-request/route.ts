import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { verifyRefundRequestToken } from "@/lib/server/refund-link";
import { createNotification } from "@/lib/notifications";
import { isRefundRequestConflict } from "@/lib/server/refund-gateway";
import { logRefundRequested, requestMeta, actorFromUserId } from "@/lib/activity-log";
import { headers } from "next/headers";

const MARKETING_CUTOFF_HOURS = 24; // must request more than this many hours before the booking's start date
const DONATION_WINDOW_HOURS = 24; // must request within this many hours of the donation

const bodySchema = z.object({
  entityType: z.enum(["MarketingBooking", "Donation"]),
  entityId: z.string().min(1),
  token: z.string().min(1),
  reason: z.string().max(2000).optional(),
});

// The no-login counterpart to the dashboard "Cancel" actions — reached from
// the link in the booking/donation confirmation email (see
// src/lib/server/refund-link.ts), for donors who are often guests with no
// account at all. Same single-stage, straight-to-admin flow as everything
// else (see docs/refund-system-plan.md §5.2); a token proves the requester
// received the original confirmation email instead of a session proving
// who they are.
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid request." } }, { status: 400 });
  }
  const { entityType, entityId, token, reason } = parsed.data;

  const validToken = await verifyRefundRequestToken(entityType, entityId, token);
  if (!validToken) {
    return NextResponse.json({ error: { code: "INVALID_LINK", message: "This link is invalid or has expired." } }, { status: 403 });
  }

  const existing = await prisma.refundRequest.findFirst({ where: { entityType, entityId, status: "pending_admin" } });
  if (existing) {
    return NextResponse.json(
      { error: { code: "REQUEST_PENDING", message: "A request for this is already pending admin review." } },
      { status: 409 },
    );
  }

  if (entityType === "MarketingBooking") {
    const booking = await prisma.marketingBooking.findUnique({ where: { id: entityId } });
    if (!booking) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Booking not found." } }, { status: 404 });
    if (booking.status === "rejected" || booking.status === "cancelled") {
      return NextResponse.json({ error: { code: "CONFLICT", message: "This booking can't be cancelled." } }, { status: 409 });
    }
    const cutoff = new Date(booking.startDate.getTime() - MARKETING_CUTOFF_HOURS * 60 * 60 * 1000);
    if (new Date() > cutoff) {
      return NextResponse.json(
        {
          error: {
            code: "WINDOW_EXPIRED",
            message: `Cancellation requests must be made at least ${MARKETING_CUTOFF_HOURS} hours before the booking starts.`,
          },
        },
        { status: 409 },
      );
    }

    const totalAmount = Math.round((Number(booking.gatewayAmount) + Number(booking.walletAmount)) * 100) / 100;
    try {
      await prisma.refundRequest.create({
        data: {
          entityType: "MarketingBooking",
          entityId,
          requestedById: booking.userId,
          requestedByRole: booking.role,
          reason: reason?.trim() || null,
          requestedAmount: totalAmount,
          currency: booking.currency,
          gateway: booking.paidVia,
          status: "pending_admin",
        },
      });
      await logRefundRequested(prisma, {
        actor: await actorFromUserId(prisma, booking.userId, booking.role === "organizer" ? "organizer" : "creator"),
        entityType: "MarketingBooking",
        entityId,
        amount: totalAmount,
        currency: booking.currency,
        gateway: booking.paidVia,
        reason: reason?.trim() || null,
        request: requestMeta(await headers()),
      }).catch((err) => console.error("Failed to log refund.request:", err));
    } catch (err) {
      if (isRefundRequestConflict(err)) {
        return NextResponse.json(
          { error: { code: "REQUEST_PENDING", message: "A request for this is already pending admin review." } },
          { status: 409 },
        );
      }
      throw err;
    }
    await createNotification(prisma, {
      userId: booking.userId,
      source: "System",
      title: "Cancellation Request Received",
      body: "Your marketing booking cancellation request is now pending admin review.",
      audience: booking.role === "organizer" ? "organizer" : "creator",
    });
    return NextResponse.json({ data: { status: "pending_admin" } });
  }

  const donation = await prisma.donation.findUnique({ where: { id: entityId } });
  if (!donation) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Donation not found." } }, { status: 404 });
  if (donation.status === "Refunded") {
    return NextResponse.json({ error: { code: "CONFLICT", message: "This donation has already been refunded." } }, { status: 409 });
  }
  const cutoff = new Date(donation.createdAt.getTime() + DONATION_WINDOW_HOURS * 60 * 60 * 1000);
  if (new Date() > cutoff) {
    return NextResponse.json(
      {
        error: {
          code: "WINDOW_EXPIRED",
          message: `Refund requests must be made within ${DONATION_WINDOW_HOURS} hours of donating.`,
        },
      },
      { status: 409 },
    );
  }

  try {
    await prisma.refundRequest.create({
      data: {
        entityType: "Donation",
        entityId,
        requestedById: donation.donorId,
        requestedByRole: "donor",
        reason: reason?.trim() || null,
        // What's actually left to refund (cumulative across any earlier
        // partial refund — see decideDonation), not the original amount.
        requestedAmount: Math.round((Number(donation.amount) - Number(donation.refundAmount ?? 0)) * 100) / 100,
        currency: donation.currency,
        gateway: donation.paidVia,
        status: "pending_admin",
      },
    });
    await logRefundRequested(prisma, {
      actor: donation.donorId
        ? await actorFromUserId(prisma, donation.donorId, "user")
        : { id: null, role: "user", name: donation.donorName, email: donation.donorEmail },
      entityType: "Donation",
      entityId,
      amount: Math.round((Number(donation.amount) - Number(donation.refundAmount ?? 0)) * 100) / 100,
      currency: donation.currency,
      gateway: donation.paidVia,
      reason: reason?.trim() || null,
      request: requestMeta(await headers()),
    }).catch((err) => console.error("Failed to log refund.request:", err));
  } catch (err) {
    if (isRefundRequestConflict(err)) {
      return NextResponse.json(
        { error: { code: "REQUEST_PENDING", message: "A request for this is already pending admin review." } },
        { status: 409 },
      );
    }
    throw err;
  }

  return NextResponse.json({ data: { status: "pending_admin" } });
}
