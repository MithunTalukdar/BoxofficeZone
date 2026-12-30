import { prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { adminAlertEmail } from "@/lib/email-templates";
import { getSiteUrl } from "@/lib/site-url";
import { filterUsersEnabledForCategory, getNotificationEmail } from "@/lib/notification-preferences";

const DAY_MS = 24 * 60 * 60 * 1000;

// Weekly cron (see src/instrumentation.ts) behind the organizer "Now
// Submitting" toggle: a weekly rollup of new submissions received across an
// organizer's festival(s) in the last 7 days — distinct from the immediate
// per-submission "New Project Submissions" notification, this is the
// summary view ("X projects submitted this week").
export async function runOrganizerNowSubmittingDigest() {
  const since = new Date(Date.now() - 7 * DAY_MS);

  const submissions = await prisma.submission.findMany({
    where: { submittedAt: { gte: since }, submissionStatus: { not: "Withdrawn" } },
    select: { organizerId: true, project: { select: { title: true } }, festival: { select: { name: true } } },
  });
  if (submissions.length === 0) return { organizersChecked: 0, emailed: 0 };

  const byOrganizer = new Map<string, typeof submissions>();
  for (const s of submissions) {
    const list = byOrganizer.get(s.organizerId) ?? [];
    list.push(s);
    byOrganizer.set(s.organizerId, list);
  }

  const organizers = await prisma.user.findMany({
    where: { id: { in: [...byOrganizer.keys()] } },
    select: { id: true, email: true },
  });
  const eligible = await filterUsersEnabledForCategory(prisma, organizers, "organizer", "now_submitting");
  if (eligible.length === 0) return { organizersChecked: organizers.length, emailed: 0 };

  const siteUrl = getSiteUrl();
  const results = await Promise.allSettled(
    eligible.map(async (o) => {
      const rows = byOrganizer.get(o.id) ?? [];
      const title = `${rows.length} new submission${rows.length === 1 ? "" : "s"} this week`;
      const body = rows.slice(0, 10).map((s) => `- "${s.project.title}" → ${s.festival.name}`).join("\n");
      const to = (await getNotificationEmail(prisma, o.id, "organizer")) ?? o.email;
      return sendEmail({ to, subject: title, html: adminAlertEmail({ title, body, linkUrl: `${siteUrl}/organizer-dashboard?section=submissions` }) });
    }),
  );

  return { organizersChecked: organizers.length, emailed: results.filter((r) => r.status === "fulfilled").length };
}
