import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { getSessionUser } from "@/lib/workshops/server";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

const transferSchema = z.object({
  ticketCode: z.string().trim().min(4).max(40),
  currentEmail: z.string().trim().email().max(180),
  newName: z.string().trim().min(2).max(120),
  newEmail: z.string().trim().email().max(180),
});

export async function POST(req: Request, context: { params: Promise<{ slug: string }> }) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in required." } }, { status: 401, headers: NO_STORE });
  }
  const { slug } = await context.params;
  const parsed = transferSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: parsed.error.issues[0]?.message || "Invalid transfer details." } },
      { status: 400, headers: NO_STORE }
    );
  }
  const d = parsed.data;
  const fromEmail = d.currentEmail.toLowerCase();
  const toEmail = d.newEmail.toLowerCase();

  const res = await prisma.$transaction(async (tx) => {
    const ws = await tx.workshop.findUnique({ where: { slug }, select: { id: true, organizerUserId: true } });
    if (!ws) return { status: 404, error: { code: "NOT_FOUND", message: "Workshop not found." } };

    const booking = await tx.workshopBooking.findUnique({
      where: { ticketCode: d.ticketCode.toUpperCase() },
      include: { ticketType: true },
    });
    if (!booking || booking.workshopId !== ws.id) {
      return { status: 404, error: { code: "NOT_FOUND", message: "Booking not found." } };
    }
    const isAuthorized =
      user.isAdmin ||
      ws.organizerUserId === user.id ||
      booking.userId === user.id ||
      (user.email && user.email.toLowerCase() === booking.attendeeEmail);
    if (!isAuthorized || booking.attendeeEmail !== fromEmail) {
      return { status: 403, error: { code: "FORBIDDEN", message: "Not authorized to transfer this ticket." } };
    }
    if (!booking.ticketType.allowTransfer) {
      return { status: 409, error: { code: "TRANSFER_NOT_ALLOWED", message: "This ticket tier does not allow transfers." } };
    }
    if (booking.status !== "confirmed") {
      return { status: 409, error: { code: "INVALID_STATUS", message: "Only confirmed tickets can be transferred." } };
    }

    const updated = await tx.workshopBooking.update({
      where: { id: booking.id },
      data: {
        attendeeName: d.newName,
        attendeeEmail: toEmail,
        transferredToEmail: toEmail,
      },
      select: { id: true, ticketCode: true, attendeeName: true, attendeeEmail: true, transferredToEmail: true },
    });
    await tx.workshopAttendee.updateMany({
      where: { bookingId: booking.id, email: fromEmail },
      data: { fullName: d.newName, email: toEmail },
    });
    return { status: 200, data: updated };
  });

  if ("error" in res) return NextResponse.json({ error: res.error }, { status: res.status, headers: NO_STORE });
  return NextResponse.json({ data: res.data }, { headers: NO_STORE });
}
