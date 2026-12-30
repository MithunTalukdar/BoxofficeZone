import { prisma } from "@/lib/auth";
import { createNotification } from "@/lib/notifications";
import { sendEmail } from "@/lib/email";
import { adminAlertEmail } from "@/lib/email-templates";
import { getSiteUrl } from "@/lib/site-url";

/**
 * Delivers an admin-composed message to one creator or organizer via both
 * their dashboard inbox and email — the shared path behind every "send
 * notice" / suspend notification in the admin Video & Storage console.
 * Email failures are logged, not thrown, since the inbox notification (and
 * whatever moderation action prompted it) has already happened.
 */
export async function notifyUser(opts: {
  userId: string;
  audience: "creator" | "organizer";
  adminId: string;
  title: string;
  body: string;
  link?: string;
}) {
  await createNotification(prisma, {
    userId: opts.userId,
    source: "Platform Admin",
    senderId: opts.adminId,
    title: opts.title,
    body: opts.body,
    link: opts.link,
    audience: opts.audience,
  });

  const user = await prisma.user.findUnique({ where: { id: opts.userId }, select: { email: true } });
  if (!user?.email) return;

  const linkUrl = opts.link
    ? `${getSiteUrl()}${opts.link.startsWith("/") ? "" : "/"}${opts.link}`
    : undefined;
  try {
    await sendEmail({
      to: user.email,
      subject: opts.title,
      html: adminAlertEmail({ title: opts.title, body: opts.body, linkUrl }),
    });
  } catch (err) {
    console.error("admin video-storage notify email failed:", err);
  }
}
