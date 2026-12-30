import { prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { adminAlertEmail } from "@/lib/email-templates";
import { getSiteUrl } from "@/lib/site-url";
import { isNotificationCategoryEnabled, getNotificationEmail } from "@/lib/notification-preferences";
import { createNotification } from "@/lib/notifications";

const DAY_MS = 24 * 60 * 60 * 1000;
const DEADLINE_WARNING_DAYS = 3;

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

// Daily cron (see src/instrumentation.ts) behind the creator "Wishlist &
// Recommendations" toggle: per-favorited-festival alerts when that specific
// festival just opened for submissions, or its deadline is exactly
// DEADLINE_WARNING_DAYS away. Exact day-match (rather than a range) is the
// dedup mechanism — running once a day, each condition is true for exactly
// one calendar day per festival, so no extra "already sent" tracking column
// is needed.
export async function runWishlistAlertSweep() {
  const now = new Date();
  const deadlineTarget = new Date(now.getTime() + DEADLINE_WARNING_DAYS * DAY_MS);
  const siteUrl = getSiteUrl();

  const favorites = await prisma.creatorFavorite.findMany({
    include: { festival: { select: { id: true, name: true, slug: true, openDate: true, submissionCloseDate: true } } },
  });

  let sent = 0;
  for (const fav of favorites) {
    const { festival } = fav;
    const justOpened = festival.openDate && sameDay(festival.openDate, now);
    const deadlineNear = festival.submissionCloseDate && sameDay(festival.submissionCloseDate, deadlineTarget);
    if (!justOpened && !deadlineNear) continue;

    const title = justOpened ? `${festival.name} just opened for entries` : `${festival.name}'s deadline is in ${DEADLINE_WARNING_DAYS} days`;
    const body = justOpened
      ? `A festival on your wishlist, ${festival.name}, just opened its submission window.`
      : `A festival on your wishlist, ${festival.name}, closes for entries in ${DEADLINE_WARNING_DAYS} days.`;
    const link = `/festivals/${festival.slug}`;

    await createNotification(prisma, {
      userId: fav.creatorId,
      source: "System",
      title,
      body,
      link,
      audience: "creator",
      category: "wishlist",
    });

    if (await isNotificationCategoryEnabled(prisma, fav.creatorId, "creator", "wishlist")) {
      const creator = await prisma.user.findUnique({ where: { id: fav.creatorId }, select: { email: true } });
      if (creator?.email) {
        await sendEmail({
          to: (await getNotificationEmail(prisma, fav.creatorId, "creator")) ?? creator.email,
          subject: title,
          html: adminAlertEmail({ title, body, linkUrl: `${siteUrl}${link}` }),
        }).catch((err) => console.error("[wishlist-alerts] send failed:", err));
        sent++;
      }
    }
  }

  return { favoritesChecked: favorites.length, sent };
}
