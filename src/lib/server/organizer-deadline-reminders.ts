import { prisma } from "@/lib/auth";
import { ACTIVE_ACCOUNT } from "@/lib/account-active";
import { notifyOrganizer } from "@/lib/server/organizer-notify";

const DAY_MS = 24 * 60 * 60 * 1000;
const REMINDER_DAYS = 3;

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

// Daily cron (see src/instrumentation.ts) behind the organizer "Deadline Reminders" toggle: reminds an
// organizer REMINDER_DAYS before EACH of their festival's entry deadlines (every deadline row, plus the
// final close date if it isn't one of them). Only festivals that have been published, aren't suspended and
// whose organizer isn't mid account-deletion. Exact day-match is the dedup mechanism, same approach as
// wishlist-alerts.ts. `now` is injectable so the sweep can be tested.
export async function runOrganizerDeadlineReminderSweep(now: Date = new Date()) {
  const target = new Date(now.getTime() + REMINDER_DAYS * DAY_MS);

  const festivals = await prisma.festival.findMany({
    where: {
      publishedAt: { not: null },
      suspended: false,
      organizer: ACTIVE_ACCOUNT,
      OR: [{ submissionCloseDate: { not: null } }, { deadlines: { some: { date: { not: null } } } }],
    },
    select: {
      id: true,
      name: true,
      slug: true,
      organizerId: true,
      submissionCloseDate: true,
      deadlines: { select: { title: true, date: true }, orderBy: { sortOrder: "asc" } },
    },
  });

  let sent = 0;
  for (const festival of festivals) {
    const items: { label: string; date: Date }[] = [];
    for (const d of festival.deadlines) {
      if (d.date) items.push({ label: d.title?.trim() || "Entry deadline", date: d.date });
    }
    const close = festival.submissionCloseDate;
    if (close && !items.some((i) => sameDay(i.date, close))) items.push({ label: "Final deadline", date: close });

    for (const item of items) {
      if (!sameDay(item.date, target)) continue;
      const when = item.date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
      const result = await notifyOrganizer({
        organizerId: festival.organizerId,
        category: "deadline_reminders",
        title: `${festival.name}: ${item.label} is in ${REMINDER_DAYS} days`,
        body: `The "${item.label}" for ${festival.name} closes on ${when}.`,
        link: `/festivals/${festival.slug}`,
        linkLabel: "View Festival",
      });
      if (result.emailed) sent++;
    }
  }

  return { festivalsChecked: festivals.length, sent };
}
