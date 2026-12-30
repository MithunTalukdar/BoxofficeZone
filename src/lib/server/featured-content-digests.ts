import { ACTIVE_ACCOUNT } from "@/lib/account-active";
import { prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { adminAlertEmail } from "@/lib/email-templates";
import { getSiteUrl } from "@/lib/site-url";
import { filterUsersEnabledForCategory, getNotificationEmail } from "@/lib/notification-preferences";

// Weekly cron (see src/instrumentation.ts) behind the creator "Featured
// Festivals" toggle: currently-active admin-curated FeaturedFestival
// placements, platform-wide.
export async function runFeaturedFestivalsDigest() {
  const now = new Date();
  const featured = await prisma.featuredFestival.findMany({
    where: {
      festival: { visibility: "public", approvalStatus: "approved", suspended: false, organizer: ACTIVE_ACCOUNT },
      OR: [{ startAt: null }, { startAt: { lte: now } }],
      AND: [{ OR: [{ endAt: null }, { endAt: { gte: now } }] }],
    },
    include: { festival: { select: { name: true, slug: true } } },
    orderBy: { sortOrder: "asc" },
    take: 5,
  });
  if (featured.length === 0) return { emailed: 0 };

  const creators = await prisma.user.findMany({ where: { role: "creator", ...ACTIVE_ACCOUNT }, select: { id: true, email: true } });
  const eligible = await filterUsersEnabledForCategory(prisma, creators, "creator", "featured_festivals");
  if (eligible.length === 0) return { emailed: 0 };

  const siteUrl = getSiteUrl();
  const title = "Featured Festivals This Week";
  const body = featured.map((f) => `- ${f.festival.name} (${siteUrl}/festivals/${f.festival.slug})`).join("\n");
  const html = adminAlertEmail({ title, body, linkUrl: `${siteUrl}/festivals` });

  const results = await Promise.allSettled(
    eligible.map(async (c) => sendEmail({ to: (await getNotificationEmail(prisma, c.id, "creator")) ?? c.email, subject: title, html })),
  );
  return { emailed: results.filter((r) => r.status === "fulfilled").length };
}

// Weekly cron behind the organizer "Featured Projects" toggle: currently-
// active admin-curated FeaturedProject placements, platform-wide.
export async function runFeaturedProjectsDigest() {
  const now = new Date();
  const featured = await prisma.featuredProject.findMany({
    where: {
      project: { visibility: "public", suspended: false, creator: ACTIVE_ACCOUNT },
      OR: [{ startAt: null }, { startAt: { lte: now } }],
      AND: [{ OR: [{ endAt: null }, { endAt: { gte: now } }] }],
    },
    include: { project: { select: { title: true, slug: true, category: true } } },
    orderBy: { sortOrder: "asc" },
    take: 5,
  });
  if (featured.length === 0) return { emailed: 0 };

  const organizers = await prisma.user.findMany({ where: { hasOrganizerAccount: true, ...ACTIVE_ACCOUNT }, select: { id: true, email: true } });
  const eligible = await filterUsersEnabledForCategory(prisma, organizers, "organizer", "featured_projects");
  if (eligible.length === 0) return { emailed: 0 };

  const siteUrl = getSiteUrl();
  const title = "Featured Projects Currently Submitting";
  const body = featured.map((f) => `- ${f.project.title}${f.project.category ? ` (${f.project.category})` : ""} — ${siteUrl}/projects/${f.project.slug}`).join("\n");
  const html = adminAlertEmail({ title, body, linkUrl: `${siteUrl}/projects` });

  const results = await Promise.allSettled(
    eligible.map(async (o) => sendEmail({ to: (await getNotificationEmail(prisma, o.id, "organizer")) ?? o.email, subject: title, html })),
  );
  return { emailed: results.filter((r) => r.status === "fulfilled").length };
}
