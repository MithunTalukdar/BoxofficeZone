import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { createNotification } from "@/lib/notifications";
import { isRefundRequestConflict } from "@/lib/server/refund-gateway";
import { logRefundRequested, requestMeta } from "@/lib/activity-log";
import { headers } from "next/headers";

const bodySchema = z.object({ reason: z.string().max(2000).optional() });

// Must request more than this many hours before the booking's start date —
// same rule the email-link route (public/refund-request) enforces.
const CUTOFF_HOURS = 24;

// Single-stage — straight to admin, same as every non-ticket entity type
// (see docs/refund-system-plan.md §1/§5.2). Works for both creator- and
// organizer-role bookings on the same account, matching GET/POST
// marketing/bookings' own auth (an account can hold both roles).
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, creatorId, error } = await requireCreatorAccess("marketing", "manage");
  if (error) return error;

  const { id } = await params;
  const booking = await prisma.marketingBooking.findUnique({ where: { id } });
  if (!booking || booking.userId !== (booking.role === "creator" ? creatorId! : session!.user.id)) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Booking not found." } }, { status: 404 });
  }
  if (booking.status === "rejected" || booking.status === "cancelled") {
    return NextResponse.json({ error: { code: "CONFLICT", message: "This booking can't be cancelled." } }, { status: 409 });
  }
  const cutoff = new Date(booking.startDate.getTime() - CUTOFF_HOURS * 60 * 60 * 1000);
  if (new Date() > cutoff) {
    return NextResponse.json(
      { error: { code: "WINDOW_EXPIRED", message: `Cancellation requests must be made at least ${CUTOFF_HOURS} hours before the booking starts.` } },
      { status: 409 },
    );
  }
  const existing = await prisma.refundRequest.findFirst({
    where: { entityType: "MarketingBooking", entityId: id, status: "pending_admin" },
  });
  if (existing) {
    return NextResponse.json(
      { error: { code: "REQUEST_PENDING", message: "You already have a cancellation request pending admin review." } },
      { status: 409 },
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  const reason = parsed.success ? parsed.data.reason?.trim() || null : null;
  const totalAmount = Math.round((Number(booking.gatewayAmount) + Number(booking.walletAmount)) * 100) / 100;

  try {
    await prisma.refundRequest.create({
      data: {
        entityType: "MarketingBooking",
        entityId: id,
        requestedById: session!.user.id,
        requestedByRole: booking.role,
        reason,
        requestedAmount: totalAmount,
        currency: booking.currency,
        gateway: booking.paidVia,
        status: "pending_admin",
      },
    });
    await logRefundRequested(prisma, {
      actor: { id: session!.user.id, role: booking.role === "organizer" ? "organizer" : "creator", name: session!.user.name, email: session!.user.email },
      entityType: "MarketingBooking",
      entityId: id,
      amount: totalAmount,
      currency: booking.currency,
      gateway: booking.paidVia,
      reason,
      request: requestMeta(await headers()),
    }).catch((err) => console.error("Failed to log refund.request:", err));
  } catch (err) {
    // The findFirst check above is racy (TOCTOU). The partial unique index
    // on refund_request is the real guard against a duplicate in-flight
    // request for this booking.
    if (isRefundRequestConflict(err)) {
      return NextResponse.json(
        { error: { code: "REQUEST_PENDING", message: "You already have a cancellation request pending admin review." } },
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

  return NextResponse.json({ data: { id, status: "pending_admin" } });
}
