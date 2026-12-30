import { prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { newsPublishedEmail } from "@/lib/email-templates";
import { getSiteUrl } from "@/lib/site-url";
import { getPlatformSettings } from "@/lib/platform-settings";
import type { BlogPost } from "@/generated/prisma/client";

// Platform-wide fan-out, so this resolves opt-outs/email overrides in bulk
// (one NotificationPreference query per audience) rather than looping
// isNotificationCategoryEnabled/getNotificationEmail per user — same rule,
// scales to however many creators/organizers exist. Mirrors the recipient
// query shape used by the admin alert broadcast (src/app/api/v1/admin/alerts/route.ts).
async function resolveAudience(audience: "creator" | "organizer", category: string, where: Record<string, unknown>) {
  const users = await prisma.user.findMany({ where, select: { id: true, name: true, email: true } });
  if (users.length === 0) return [];

  const prefs = await prisma.notificationPreference.findMany({
    where: { audience, userId: { in: users.map((u) => u.id) } },
    select: { userId: true, notifyEmail: true, disabledCategories: true },
  });
  const prefByUser = new Map(prefs.map((p) => [p.userId, p]));

  return users
    .filter((u) => {
      const disabled = prefByUser.get(u.id)?.disabledCategories;
      return !(Array.isArray(disabled) && disabled.includes(category));
    })
    .map((u) => ({ id: u.id, email: prefByUser.get(u.id)?.notifyEmail || u.email }));
}

// Fires once a BlogPost actually goes live (first publish only — see the
// willPublish/status==="published" checks at the call sites in
// src/app/api/v1/admin/blog-posts/route.ts and .../[id]/route.ts). Notifies
// creators (category "news") and organizers (category "news_update")
// separately, since those are two independent toggles a dual-role user
// could have set differently.
export async function notifyNewsPublished(post: Pick<BlogPost, "title" | "excerpt" | "slug" | "coverImage">) {
  const url = `${getSiteUrl()}/news/${post.slug}`;
  const html = newsPublishedEmail({ title: post.title, excerpt: post.excerpt, coverImage: post.coverImage, url });

  // Same platform-wide "System" source gate createNotification applies per
  // recipient (see isGatedCategoryAllowed in src/lib/notifications.ts) — a
  // single settings read here instead of per-user, since it's not per-user data.
  const settings = await getPlatformSettings(prisma);
  const [creators, organizers] = await Promise.all([
    settings.systemNotificationsForCreators ? resolveAudience("creator", "news", { role: "creator" }) : Promise.resolve([]),
    settings.systemNotificationsForOrganizers ? resolveAudience("organizer", "news_update", { hasOrganizerAccount: true }) : Promise.resolve([]),
  ]);
  const recipients = [...creators, ...organizers];
  if (recipients.length === 0) return { notified: 0, emailed: 0 };

  await prisma.notification.createMany({
    data: [
      ...creators.map((r) => ({ userId: r.id, source: "System", title: "New from BoxOfficeZone", body: post.title, link: url, audience: "creator" as const })),
      ...organizers.map((r) => ({ userId: r.id, source: "System", title: "New from BoxOfficeZone", body: post.title, link: url, audience: "organizer" as const })),
    ],
  });

  const results = await Promise.allSettled(
    recipients.map((r) => sendEmail({ to: r.email, subject: `New on BoxOfficeZone: ${post.title}`, html })),
  );
  const emailed = results.filter((r) => r.status === "fulfilled").length;

  return { notified: recipients.length, emailed };
}
