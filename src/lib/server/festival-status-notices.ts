import { prisma } from "@/lib/auth";
import { ACTIVE_ACCOUNT } from "@/lib/account-active";
import { notifyOrganizer } from "@/lib/server/organizer-notify";

const DAY_MS = 24 * 60 * 60 * 1000;

// Daily cron (see src/instrumentation.ts) behind the organizer "Festival Verification, Open & Closed"
// toggle: tells an organizer when their (live, approved) festival opens for submissions and when it
// closes. A date counts when it fell in the last 24 hours, so a once-a-day run sends each notice once.
// `now` is injectable so the sweep can be tested.
export async function runFestivalStatusNoticeSweep(now: Date = new Date()) {
  const since = new Date(now.getTime() - DAY_MS);

  const festivals = await prisma.festival.findMany({
    where: {
      publishedAt: { not: null },
      suspended: false,
      approvalStatus: "approved",
      organizer: ACTIVE_ACCOUNT,
      OR: [{ openDate: { gt: since, lte: now } }, { submissionCloseDate: { gt: since, lte: now } }],
    },
    select: { id: true, name: true, slug: true, organizerId: true, openDate: true, submissionCloseDate: true },
  });

  let sent = 0;
  for (const festival of festivals) {
    const link = `/festivals/${festival.slug}`;
    if (festival.openDate && festival.openDate > since && festival.openDate <= now) {
      const r = await notifyOrganizer({
        organizerId: festival.organizerId,
        category: "verification_status",
        source: "Festival",
        title: `${festival.name} is now open for submissions`,
        body: `Submissions for ${festival.name} are now open. Filmmakers can start sending in their projects.`,
        link,
        linkLabel: "View Festival",
      });
      if (r.emailed) sent++;
    }
    if (festival.submissionCloseDate && festival.submissionCloseDate > since && festival.submissionCloseDate <= now) {
      const r = await notifyOrganizer({
        organizerId: festival.organizerId,
        category: "verification_status",
        source: "Festival",
        title: `${festival.name} has closed for submissions`,
        body: `Submissions for ${festival.name} are now closed. You can start reviewing the entries you received.`,
        link,
        linkLabel: "View Festival",
      });
      if (r.emailed) sent++;
    }
  }

  return { festivalsChecked: festivals.length, sent };
}
