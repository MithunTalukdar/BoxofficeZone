import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { sendEmail } from "@/lib/email";
import { adminAlertEmail } from "@/lib/email-templates";
import { getSiteUrl } from "@/lib/site-url";

export async function GET() {
  const { session, error } = await requireChannelPermission("alerts-emails", "view");
  if (error) return error;

  const recent = await prisma.notification.findMany({
    where: { senderId: session!.user.id },
    select: { id: true, source: true, title: true, body: true, createdAt: true, user: { select: { email: true } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  // Group by source+title+body+createdAt-minute so a single broadcast shows as
  // one row, not one row per recipient.
  const grouped = new Map<string, { source: string; title: string; body: string; createdAt: string; recipients: number }>();
  for (const n of recent) {
    const bucketMinute = new Date(n.createdAt).toISOString().slice(0, 16);
    const key = `${n.source}|${n.title}|${n.body}|${bucketMinute}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.recipients += 1;
    } else {
      grouped.set(key, { source: n.source, title: n.title, body: n.body, createdAt: n.createdAt.toISOString(), recipients: 1 });
    }
  }

  return NextResponse.json({ data: Array.from(grouped.values()) });
}

// Which Notifications-panel toggle gates this broadcast, per recipient
// dashboard — null means that dashboard has no matching toggle, so
// recipients on that side are never suppressed (same as any other category
// that dashboard doesn't expose).
const TOPICS: Record<string, { creator: string | null; organizer: string | null }> = {
  system: { creator: "system_messages", organizer: "system_message_update" },
  marketing: { creator: "marketing", organizer: "marketing" },
  api_webhooks: { creator: "api_webhooks", organizer: "api_webhooks" },
  new_features: { creator: "new_features", organizer: null },
  // Organizer-side mailers the admin sends by hand — gated by the matching Notifications Setup toggle.
  featured_projects: { creator: null, organizer: "featured_projects" },
  now_submitting: { creator: null, organizer: "now_submitting" },
  articles: { creator: "news", organizer: "news_update" },
};

const bodySchema = z.object({
  audience: z.enum(["all", "creators", "organizers", "specific"]),
  userId: z.string().optional(),
  email: z.string().email().optional(),
  source: z.string().trim().min(1).max(60).default("Platform Admin"),
  title: z.string().min(1).max(120),
  body: z.string().min(1).max(1000),
  link: z.string().optional(),
  channel: z.enum(["inbox", "email", "both"]).default("both"),
  topic: z.enum(["system", "marketing", "api_webhooks", "new_features", "featured_projects", "now_submitting", "articles"]).default("system"),
});

export async function POST(req: Request) {
  const { session, error } = await requireChannelPermission("alerts-emails", "edit");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  let recipients: { id: string; email: string; role: string; hasOrganizerAccount: boolean }[];
  if (b.audience === "specific") {
    const where = b.userId ? { id: b.userId } : b.email ? { email: b.email } : null;
    if (!where) {
      return NextResponse.json({ error: { code: "BAD_REQUEST", message: "A recipient is required." } }, { status: 400 });
    }
    const user = await prisma.user.findUnique({ where, select: { id: true, email: true, role: true, hasOrganizerAccount: true } });
    if (!user) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "No matching user found." } }, { status: 404 });
    }
    recipients = [user];
  } else {
    const where = b.audience === "creators" ? { role: "creator" } : b.audience === "organizers" ? { hasOrganizerAccount: true } : {};
    recipients = await prisma.user.findMany({ where, select: { id: true, email: true, role: true, hasOrganizerAccount: true } });
  }

  if (recipients.length === 0) {
    return NextResponse.json({ error: { code: "NO_RECIPIENTS", message: "No matching recipients found." } }, { status: 400 });
  }

  // Each recipient's own dashboard determines which toggle gates this send —
  // a dual-role account could have "System Messages" on for their creator
  // inbox and off for their organizer one. Bulk-fetch preferences once
  // rather than one isNotificationCategoryEnabled call per recipient (same
  // approach as notifyNewsPublished in news-notifications.ts).
  const audiences = recipients.map((r) => ({ userId: r.id, audience: r.hasOrganizerAccount ? "organizer" : "creator" }));
  const prefs = await prisma.notificationPreference.findMany({
    where: { userId: { in: recipients.map((r) => r.id) } },
    select: { userId: true, audience: true, disabledCategories: true },
  });
  const prefByKey = new Map(prefs.map((p) => [`${p.userId}:${p.audience}`, p.disabledCategories]));
  const topic = TOPICS[b.topic];
  const categoryFor = (audience: string) => (audience === "organizer" ? topic.organizer : topic.creator);
  const allowed = new Map(
    audiences.map(({ userId, audience }) => {
      const category = categoryFor(audience);
      if (!category) return [userId, { allowed: true, audience }];
      const disabled = prefByKey.get(`${userId}:${audience}`);
      const isDisabled = Array.isArray(disabled) && (disabled as unknown[]).includes(category);
      return [userId, { allowed: !isDisabled, audience }];
    }),
  );
  const eligibleRecipients = recipients.filter((r) => allowed.get(r.id)?.allowed);

  if (eligibleRecipients.length === 0) {
    return NextResponse.json({ data: { sent: 0, emailsSent: 0, suppressed: recipients.length } });
  }

  if (b.channel !== "email") {
    await prisma.notification.createMany({
      data: eligibleRecipients.map(({ id: userId }) => ({
        userId,
        senderId: session!.user.id,
        source: b.source,
        title: b.title,
        body: b.body,
        link: b.link || null,
        audience: allowed.get(userId)!.audience,
      })),
    });
  }

  let emailsSent = 0;
  if (b.channel !== "inbox") {
    const linkUrl = b.link ? `${getSiteUrl()}${b.link.startsWith("/") ? "" : "/"}${b.link}` : undefined;
    const html = adminAlertEmail({ title: b.title, body: b.body, linkUrl });
    const results = await Promise.allSettled(
      eligibleRecipients.map(({ email }) => sendEmail({ to: email, subject: b.title, html })),
    );
    emailsSent = results.filter(r => r.status === "fulfilled").length;
    const emailFailures = results.length - emailsSent;
    if (emailFailures > 0) {
      console.error(`Admin alert: ${emailFailures} of ${results.length} emails failed to send.`);
    }
  }

  return NextResponse.json({ data: { sent: eligibleRecipients.length, emailsSent, suppressed: recipients.length - eligibleRecipients.length } });
}
