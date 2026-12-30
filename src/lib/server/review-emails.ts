import { prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { testimonialSubmittedEmail } from "@/lib/email-templates";
import { createNotification } from "@/lib/notifications";
import { isNotificationCategoryEnabled, getNotificationEmail } from "@/lib/notification-preferences";
import { getSiteUrl } from "@/lib/site-url";
import type { Review } from "@/generated/prisma/client";

export async function sendTestimonialSubmittedNotification(params: {
  review: Pick<Review, "overall" | "text">;
  organizer: { id: string; name: string; email: string };
  creatorName: string;
  festivalName: string;
  projectTitle: string;
}) {
  const { review, organizer, creatorName, festivalName, projectTitle } = params;
  const manageUrl = `${getSiteUrl()}/organizer-dashboard?section=reviews`;

  await createNotification(prisma, {
    userId: organizer.id,
    source: "Festival",
    title: `New review from ${creatorName}`,
    body: `"${projectTitle}" left a ${review.overall}-star review for ${festivalName}.`,
    link: manageUrl,
    audience: "organizer",
    category: "testimonials_update",
  });

  if (!(await isNotificationCategoryEnabled(prisma, organizer.id, "organizer", "testimonials_update"))) return;

  await sendEmail({
    to: (await getNotificationEmail(prisma, organizer.id, "organizer")) ?? organizer.email,
    subject: `New Review for ${festivalName} — ${review.overall}★`,
    html: testimonialSubmittedEmail({
      organizerName: organizer.name,
      creatorName,
      festivalName,
      projectTitle,
      overall: review.overall,
      text: review.text,
      manageUrl,
    }),
  });
}
