import { prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { adminAlertEmail } from "@/lib/email-templates";
import { getSiteUrl } from "@/lib/site-url";
import { isNotificationCategoryEnabled, getNotificationEmail } from "@/lib/notification-preferences";
import { createNotification } from "@/lib/notifications";

const DAY_MS = 24 * 60 * 60 * 1000;

// Daily cron (see src/instrumentation.ts) behind the creator "Festival
// Reviews" toggle: once a festival a creator submitted to has finished
// (eventEndDate passed in the last day) and they haven't already reviewed
// it, invite them to leave feedback. The 1-day-old window (rather than "any
// festival that's ever ended") is the dedup mechanism — same exact-window
// approach as wishlist-alerts.ts and organizer-deadline-reminders.ts.
export async function runFestivalReviewEligibilitySweep() {
  const now = new Date();
  const oneDayAgo = new Date(now.getTime() - DAY_MS);

  const submissions = await prisma.submission.findMany({
    where: {
      submissionStatus: { notIn: ["Withdrawn", "Disqualified"] },
      festival: { eventEndDate: { gte: oneDayAgo, lt: now } },
      review: null,
    },
    include: { festival: { select: { name: true, slug: true } } },
  });

  let sent = 0;
  for (const submission of submissions) {
    const title = `Rate your experience with ${submission.festival.name}`;
    const body = `${submission.festival.name} has wrapped up — you're now eligible to leave feedback for festivals you've entered.`;
    const link = `/festivals/${submission.festival.slug}`;

    await createNotification(prisma, {
      userId: submission.creatorId,
      source: "System",
      title,
      body,
      link,
      audience: "creator",
      category: "festival_reviews",
    });

    if (await isNotificationCategoryEnabled(prisma, submission.creatorId, "creator", "festival_reviews")) {
      const creator = await prisma.user.findUnique({ where: { id: submission.creatorId }, select: { email: true } });
      if (creator?.email) {
        await sendEmail({
          to: (await getNotificationEmail(prisma, submission.creatorId, "creator")) ?? creator.email,
          subject: title,
          html: adminAlertEmail({ title, body, linkUrl: `${getSiteUrl()}${link}` }),
        }).catch((err) => console.error("[festival-review-eligibility] send failed:", err));
        sent++;
      }
    }
  }

  return { submissionsChecked: submissions.length, sent };
}
