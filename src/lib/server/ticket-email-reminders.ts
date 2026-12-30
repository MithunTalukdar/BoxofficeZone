import { prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { ticketEventReminderEmail, ticketPostEventThankYouEmail } from "@/lib/email-templates";
import { getSiteUrl } from "@/lib/site-url";
import { formatEventDate } from "@/lib/server/booking-confirmation";
import { isNotificationCategoryEnabledForEmail } from "@/lib/notification-preferences";

const DAY_MS = 24 * 60 * 60 * 1000;

// Hourly sweep (see src/instrumentation.ts): for every festival with tickets
// and an event date, sends the 1-week/1-day reminders and the post-event
// thank-you to each confirmed order that hasn't received that email yet —
// tracked per order, not per festival, so a ticket bought after a reminder
// window still gets its own reminders instead of being silently skipped.
export async function runTicketEmailSweep() {
  const now = new Date();

  const festivals = await prisma.festival.findMany({
    where: {
      hasTickets: true,
      eventStartDate: { not: null },
      OR: [
        { ticketReminder1WeekEnabled: true },
        { ticketReminder1DayEnabled: true },
        { ticketPostEventThankYouEnabled: true },
      ],
    },
  });

  const siteUrl = getSiteUrl();
  let reminder1WeekSent = 0;
  let reminder1DaySent = 0;
  let thankYouSent = 0;

  for (const festival of festivals) {
    const start = festival.eventStartDate!;
    const end = festival.eventEndDate ?? start;
    const eventDateLabel = formatEventDate(start, festival.eventEndDate, festival.fromTime, festival.toTime, festival.timezone);

    const in1Week = festival.ticketReminder1WeekEnabled && now.getTime() >= start.getTime() - 7 * DAY_MS && now < start;
    const in1Day = festival.ticketReminder1DayEnabled && now.getTime() >= start.getTime() - 1 * DAY_MS && now < start;
    const pastEvent = festival.ticketPostEventThankYouEnabled && now >= end;

    if (!in1Week && !in1Day && !pastEvent) continue;

    const orders = await prisma.ticketOrder.findMany({
      where: {
        festivalId: festival.id,
        status: "Confirmed",
        OR: [
          in1Week ? { reminder1WeekSentAt: null } : undefined,
          in1Day ? { reminder1DaySentAt: null } : undefined,
          pastEvent ? { postEventThankYouSentAt: null } : undefined,
        ].filter((c): c is NonNullable<typeof c> => !!c),
      },
      include: { ticketType: true },
    });

    // Group by bookingRef so a multi-ticket-type booking gets one email, not
    // one per line item.
    const byBookingRef = new Map<string, typeof orders>();
    for (const o of orders) {
      const list = byBookingRef.get(o.bookingRef) ?? [];
      list.push(o);
      byBookingRef.set(o.bookingRef, list);
    }

    for (const [bookingRef, lines] of byBookingRef) {
      const buyer = lines[0];
      const manageUrl = `${siteUrl}/festivals/${festival.slug}/ticket/${buyer.id}`;
      const ticketsEnabled = await isNotificationCategoryEnabledForEmail(prisma, buyer.buyerEmail, "creator", "tickets");

      if (in1Week && lines.some((l) => !l.reminder1WeekSentAt)) {
        if (ticketsEnabled) {
          await sendEmail({
            to: buyer.buyerEmail,
            subject: `Reminder: ${festival.name} is one week away`,
            html: ticketEventReminderEmail({
              buyerName: buyer.buyerName,
              festivalName: festival.name,
              festivalLocation: festival.location ?? "",
              eventDateLabel,
              bookingRef,
              ticketNames: lines.map((l) => l.ticketType.name),
              daysLeft: 7,
              manageUrl,
            }),
          }).catch((err) => console.error("[ticket-email-reminders] 1-week reminder failed:", err));
        }
        await prisma.ticketOrder.updateMany({
          where: { id: { in: lines.map((l) => l.id) } },
          data: { reminder1WeekSentAt: now },
        });
        reminder1WeekSent++;
      }

      if (in1Day && lines.some((l) => !l.reminder1DaySentAt)) {
        if (ticketsEnabled) {
          await sendEmail({
            to: buyer.buyerEmail,
            subject: `Reminder: ${festival.name} is tomorrow`,
            html: ticketEventReminderEmail({
              buyerName: buyer.buyerName,
              festivalName: festival.name,
              festivalLocation: festival.location ?? "",
              eventDateLabel,
              bookingRef,
              ticketNames: lines.map((l) => l.ticketType.name),
              daysLeft: 1,
              manageUrl,
            }),
          }).catch((err) => console.error("[ticket-email-reminders] 1-day reminder failed:", err));
        }
        await prisma.ticketOrder.updateMany({
          where: { id: { in: lines.map((l) => l.id) } },
          data: { reminder1DaySentAt: now },
        });
        reminder1DaySent++;
      }

      if (pastEvent && lines.some((l) => !l.postEventThankYouSentAt)) {
        if (ticketsEnabled) {
          await sendEmail({
            to: buyer.buyerEmail,
            subject: `Thank you for attending ${festival.name}`,
            html: ticketPostEventThankYouEmail({ buyerName: buyer.buyerName, festivalName: festival.name }),
          }).catch((err) => console.error("[ticket-email-reminders] post-event thank-you failed:", err));
        }
        await prisma.ticketOrder.updateMany({
          where: { id: { in: lines.map((l) => l.id) } },
          data: { postEventThankYouSentAt: now },
        });
        thankYouSent++;
      }
    }
  }

  return { festivalsChecked: festivals.length, reminder1WeekSent, reminder1DaySent, thankYouSent };
}
