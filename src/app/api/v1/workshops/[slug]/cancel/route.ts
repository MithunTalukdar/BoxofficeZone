import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { getSessionUser } from "@/lib/workshops/server";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

const cancelSchema = z.object({
  ticketCode: z.string().trim().min(4).max(40),
  reason: z.string().trim().max(1000).default(""),
});

export async function POST(req: Request, context: { params: Promise<{ slug: string }> }) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in required." } }, { status: 401, headers: NO_STORE });
  }
  const { slug } = await context.params;
  const parsed = cancelSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "Valid ticket code required." } },
      { status: 400, headers: NO_STORE }
    );
  }
  const d = parsed.data;

  const res = await prisma.$transaction(async (tx) => {
    const ws = await tx.workshop.findUnique({ where: { slug }, select: { id: true, organizerUserId: true } });
    if (!ws) return { status: 404, error: { code: "NOT_FOUND", message: "Workshop not found." } };

    const booking = await tx.workshopBooking.findUnique({ where: { ticketCode: d.ticketCode.toUpperCase() } });
    if (!booking || booking.workshopId !== ws.id) {
      return { status: 404, error: { code: "NOT_FOUND", message: "Booking not found." } };
    }
    const isAuthorized =
      user.isAdmin ||
      ws.organizerUserId === user.id ||
      booking.userId === user.id ||
      (user.email && user.email.toLowerCase() === booking.attendeeEmail);
    if (!isAuthorized) {
      return { status: 403, error: { code: "FORBIDDEN", message: "Not authorized to cancel this booking." } };
    }
    if (booking.status === "cancelled" || booking.status === "refund_requested") {
      return { status: 409, error: { code: "ALREADY_CANCELLED", message: `Booking is already ${booking.status}.` } };
    }

    const isPaid = Number(booking.totalAmount) > 0 && booking.paymentStatus === "paid";
    const nextStatus = isPaid ? "refund_requested" : "cancelled";
    const updated = await tx.workshopBooking.updateMany({
      where: { id: booking.id, status: booking.status },
      data: {
        status: nextStatus,
        refundReason: d.reason || null,
      },
    });
    if (updated.count === 0) {
      return { status: 409, error: { code: "CONFLICT", message: "Booking status changed. Refresh and retry." } };
    }
    return {
      status: 200,
      data: {
        ticketCode: booking.ticketCode,
        status: nextStatus,
        message: isPaid
          ? "Refund requested for review. Gateway refund completes once payment keys are configured."
          : "Booking cancelled and seats released.",
      },
    };
  });

  if ("error" in res) return NextResponse.json({ error: res.error }, { status: res.status, headers: NO_STORE });
  return NextResponse.json({ data: res.data }, { headers: NO_STORE });
}
