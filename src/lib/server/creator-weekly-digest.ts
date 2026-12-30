import { prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { adminAlertEmail } from "@/lib/email-templates";
import { getSiteUrl } from "@/lib/site-url";
import { filterUsersEnabledForCategory, getNotificationEmail } from "@/lib/notification-preferences";
import { FESTIVAL_PUBLIC_WHERE } from "@/lib/server/public-festivals";

const DAY_MS = 24 * 60 * 60 * 1000;

// Weekly cron (see src/instrumentation.ts) behind the creator "This Week in
// Festivals" toggle: a roundup of festivals with an entry deadline in the
// next 7 days, plus festivals that opened for submissions in the last 7
// days — platform-wide, not scoped to any one creator's wishlist (that's
// the separate, per-festival "wishlist" toggle/sweep).
export async function runCreatorWeeklyDigest() {
  const now = new Date();
  const in7Days = new Date(now.getTime() + 7 * DAY_MS);
  const past7Days = new Date(now.getTime() - 7 * DAY_MS);

  const [closingSoon, newlyOpened] = await Promise.all([
    prisma.festival.findMany({
      where: { visibility: "public", ...FESTIVAL_PUBLIC_WHERE, submissionCloseDate: { gte: now, lte: in7Days } },
      select: { name: true, slug: true, submissionCloseDate: true },
      orderBy: { submissionCloseDate: "asc" },
      take: 5,
    }),
    prisma.festival.findMany({
      where: { visibility: "public", ...FESTIVAL_PUBLIC_WHERE, openDate: { gte: past7Days, lte: now } },
      select: { name: true, slug: true },
      orderBy: { openDate: "desc" },
      take: 5,
    }),
  ]);

  if (closingSoon.length === 0 && newlyOpened.length === 0) {
    return { creatorsChecked: 0, emailed: 0 };
  }

  const creators = await prisma.user.findMany({ where: { role: "creator" }, select: { id: true, email: true } });
  const eligible = await filterUsersEnabledForCategory(prisma, creators, "creator", "weekly_digest");
  if (eligible.length === 0) return { creatorsChecked: creators.length, emailed: 0 };

  const siteUrl = getSiteUrl();
  const lines: string[] = [];
  if (closingSoon.length > 0) {
    lines.push("Deadlines closing soon:");
    for (const f of closingSoon) {
      lines.push(`- ${f.name} — closes ${f.submissionCloseDate!.toLocaleDateString("en-US", { month: "short", day: "numeric" })} (${siteUrl}/festivals/${f.slug})`);
    }
  }
  if (newlyOpened.length > 0) {
    if (lines.length > 0) lines.push("");
    lines.push("Newly opened calls:");
    for (const f of newlyOpened) {
      lines.push(`- ${f.name} (${siteUrl}/festivals/${f.slug})`);
    }
  }
  const title = "This Week in Festivals";
  const body = lines.join("\n");
  const html = adminAlertEmail({ title, body, linkUrl: `${siteUrl}/festivals` });

  const results = await Promise.allSettled(
    eligible.map(async (c) => {
      const to = (await getNotificationEmail(prisma, c.id, "creator")) ?? c.email;
      return sendEmail({ to, subject: title, html });
    }),
  );
  const emailed = results.filter((r) => r.status === "fulfilled").length;

  return { creatorsChecked: creators.length, emailed };
}
