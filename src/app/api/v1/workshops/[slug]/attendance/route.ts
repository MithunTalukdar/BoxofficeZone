import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { isAttendeeEligibleForCertificate } from "@/lib/workshops/constants";
import { generateWorkshopCertificateNumber, getSessionUser } from "@/lib/workshops/server";
import { attendanceUpdateSchema } from "@/lib/workshops/validation";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

export async function GET(req: Request, context: { params: Promise<{ slug: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in required." } }, { status: 401, headers: NO_STORE });
  const { slug } = await context.params;
  const ws = await prisma.workshop.findUnique({ where: { slug }, select: { id: true, organizerUserId: true, title: true } });
  if (!ws) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Workshop not found." } }, { status: 404, headers: NO_STORE });
  if (ws.organizerUserId !== user.id && !user.isAdmin) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Access denied." } }, { status: 403, headers: NO_STORE });
  }

  const attendees = await prisma.workshopAttendee.findMany({
    where: { workshopId: ws.id },
    include: {
      booking: {
        select: {
          ticketCode: true,
          status: true,
          paymentStatus: true,
          totalAmount: true,
          currency: true,
          ticketType: { select: { name: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const url = new URL(req.url);
  if (url.searchParams.get("format") === "csv") {
    const csv = toCsv(attendees, [
      { header: "Ticket Code", value: (a) => a.booking.ticketCode },
      { header: "Full Name", value: (a) => a.fullName },
      { header: "Email", value: (a) => a.email },
      { header: "Phone", value: (a) => a.phone ?? "" },
      { header: "Ticket Tier", value: (a) => a.booking.ticketType.name },
      { header: "Booking Status", value: (a) => a.booking.status },
      { header: "QR Code", value: (a) => a.qrCode },
      { header: "Checked In", value: (a) => (a.checkedIn ? "Yes" : "No") },
      { header: "Attendance %", value: (a) => a.attendancePct },
    ]);
    return new NextResponse(csv, {
      headers: {
        ...NO_STORE,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="workshop-attendees-${slug}.csv"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  return NextResponse.json(
    {
      data: attendees.map((a) => ({
        id: a.id,
        bookingId: a.bookingId,
        fullName: a.fullName,
        email: a.email,
        phone: a.phone,
        qrCode: a.qrCode,
        checkedIn: a.checkedIn,
        checkedInAt: a.checkedInAt?.toISOString() ?? null,
        sessionsAttended: a.sessionsAttended,
        attendancePct: a.attendancePct,
        assignmentSubmitted: a.assignmentSubmitted,
        instructorApproved: a.instructorApproved,
        assessmentPassed: a.assessmentPassed,
        ticketCode: a.booking.ticketCode,
        ticketType: a.booking.ticketType.name,
        bookingStatus: a.booking.status,
        paymentStatus: a.booking.paymentStatus,
        totalAmount: Number(a.booking.totalAmount),
        currency: a.booking.currency,
      })),
    },
    { headers: NO_STORE }
  );
}

export async function POST(req: Request, context: { params: Promise<{ slug: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in required." } }, { status: 401, headers: NO_STORE });
  const { slug } = await context.params;
  const ws = await prisma.workshop.findUnique({
    where: { slug },
    include: { provider: { select: { displayName: true } } },
  });
  if (!ws) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Workshop not found." } }, { status: 404, headers: NO_STORE });
  if (ws.organizerUserId !== user.id && !user.isAdmin) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Access denied." } }, { status: 403, headers: NO_STORE });
  }

  const parsed = attendanceUpdateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || (!parsed.data.attendeeId && !parsed.data.qrCode)) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "Provide attendeeId or qrCode." } },
      { status: 400, headers: NO_STORE }
    );
  }
  const d = parsed.data;
  const attendee = await prisma.workshopAttendee.findFirst({
    where: {
      workshopId: ws.id,
      ...(d.attendeeId ? { id: d.attendeeId } : { qrCode: d.qrCode }),
    },
  });
  if (!attendee) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Attendee not found for this workshop." } }, { status: 404, headers: NO_STORE });
  }

  const updated = await prisma.workshopAttendee.update({
    where: { id: attendee.id },
    data: {
      ...(d.checkedIn !== undefined ? { checkedIn: d.checkedIn, checkedInAt: d.checkedIn ? new Date() : null } : {}),
      ...(d.sessionsAttended !== undefined ? { sessionsAttended: d.sessionsAttended } : {}),
      ...(d.attendancePct !== undefined ? { attendancePct: d.attendancePct } : {}),
      ...(d.assignmentSubmitted !== undefined ? { assignmentSubmitted: d.assignmentSubmitted } : {}),
      ...(d.instructorApproved !== undefined ? { instructorApproved: d.instructorApproved } : {}),
      ...(d.assessmentPassed !== undefined ? { assessmentPassed: d.assessmentPassed } : {}),
    },
  });

  let autoCertificateNumber: string | null = null;
  if (
    ws.certificateIncluded &&
    ws.certificateRule !== "manual" &&
    isAttendeeEligibleForCertificate(ws.certificateRule, ws.minAttendancePct, updated)
  ) {
    const existingCert = await prisma.workshopCertificate.findFirst({
      where: { workshopId: ws.id, attendeeId: updated.id },
      select: { certificateNumber: true },
    });
    if (!existingCert) {
      const dateLabel = ws.startAt ? ws.startAt.toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);
      const createdCert = await prisma.workshopCertificate.create({
        data: {
          certificateNumber: generateWorkshopCertificateNumber(),
          workshopId: ws.id,
          bookingId: updated.bookingId,
          attendeeId: updated.id,
          participantName: updated.fullName,
          participantEmail: updated.email,
          workshopTitle: ws.title,
          providerName: ws.provider.displayName,
          workshopDateLabel: dateLabel,
          certificateType: ws.certificateType,
          authorizedSignature: ws.authorizedSignature ?? ws.provider.displayName,
        },
        select: { certificateNumber: true },
      });
      autoCertificateNumber = createdCert.certificateNumber;
    }
  }

  return NextResponse.json(
    {
      data: {
        ...updated,
        checkedInAt: updated.checkedInAt?.toISOString() ?? null,
        autoCertificateNumber,
      },
    },
    { headers: NO_STORE }
  );
}
