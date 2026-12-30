import { prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { workshopReminderEmail } from "@/lib/email-templates";
import { getSiteUrl } from "@/lib/site-url";

// Sends one 24-hour reminder email per confirmed workshop booking.
// Deduplication uses Verification records with stable deterministic ids so no
// extra schema migration is needed and both PostgreSQL & MongoDB work identically.
export async function runWorkshopReminderSweep() {
  const now = new Date();
  const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const upcoming = await prisma.workshop.findMany({
    where: {
      status: { in: ["published", "booking_open", "booking_closed"] },
      startAt: { gte: now, lte: in24h },
    },
    include: {
      bookings: {
        where: { status: "confirmed" },
        select: { id: true, ticketCode: true, attendeeName: true, attendeeEmail: true },
      },
    },
  });

  let sent = 0;
  let checked = 0;
  const siteUrl = getSiteUrl();

  for (const ws of upcoming) {
    const dateLabel = ws.startAt
      ? `${ws.startAt.toISOString().slice(0, 16).replace("T", " ")} UTC (${ws.timezone})`
      : "TBA";

    for (const booking of ws.bookings) {
      checked++;
      const markerId = `ws-reminder-24h-${booking.id}`;
      const existing = await prisma.verification.findUnique({ where: { id: markerId } });
      if (existing) continue;

      try {
        await sendEmail({
          to: booking.attendeeEmail,
          subject: `Reminder: ${ws.title} starts within 24 hours`,
          html: workshopReminderEmail({
            attendeeName: booking.attendeeName,
            workshopTitle: ws.title,
            ticketCode: booking.ticketCode,
            dateLabel,
            mode: ws.mode,
            venueOrNote: ws.venueName || ws.meetingLink || "Details provided by host",
            workshopUrl: `${siteUrl}/workshops/${encodeURIComponent(ws.slug)}`,
          }),
        });
        await prisma.verification.create({
          data: {
            id: markerId,
            identifier: `workshop-reminder:${ws.id}`,
            value: new Date().toISOString(),
            expiresAt: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
          },
        }).catch(() => {});
        sent++;
      } catch (err) {
        console.error("[workshop-reminders] send failed:", booking.ticketCode, err);
      }
    }
  }

  return { workshops: upcoming.length, checked, sent };
}
