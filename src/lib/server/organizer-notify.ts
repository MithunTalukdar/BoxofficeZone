import { prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { adminAlertEmail } from "@/lib/email-templates";
import { getSiteUrl } from "@/lib/site-url";
import { createNotification } from "@/lib/notifications";
import { isNotificationCategoryEnabled, getNotificationEmail } from "@/lib/notification-preferences";

// An inbox notification plus an email to an organizer, each honouring the organizer's own
// Notifications Setup toggle for `category`. `link` is a site path ("/festivals/my-fest"); the email
// gets it as a button labelled `linkLabel`.
export async function notifyOrganizer(params: {
  organizerId: string;
  category: string;
  source?: string;
  title: string;
  body: string;
  link?: string;
  linkLabel?: string;
}): Promise<{ emailed: boolean }> {
  const { organizerId, category, title, body, link, linkLabel } = params;
  await createNotification(prisma, {
    userId: organizerId,
    source: params.source ?? "System",
    title,
    body,
    link,
    audience: "organizer",
    category,
  });
  if (!(await isNotificationCategoryEnabled(prisma, organizerId, "organizer", category))) return { emailed: false };

  const organizer = await prisma.user.findUnique({ where: { id: organizerId }, select: { email: true } });
  if (!organizer?.email) return { emailed: false };
  const to = (await getNotificationEmail(prisma, organizerId, "organizer")) ?? organizer.email;
  try {
    await sendEmail({
      to,
      subject: title,
      html: adminAlertEmail({ title, body, linkUrl: link ? `${getSiteUrl()}${link}` : undefined, linkLabel }),
    });
    return { emailed: true };
  } catch (err) {
    console.error(`[notifyOrganizer:${category}] email failed:`, err);
    return { emailed: false };
  }
}
