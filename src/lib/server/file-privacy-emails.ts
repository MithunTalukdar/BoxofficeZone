import { prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { filePasswordRequestedEmail } from "@/lib/email-templates";
import { isNotificationCategoryEnabled, getNotificationEmail } from "@/lib/notification-preferences";

export async function sendFilePasswordRequestedEmail(params: {
  creator: { id: string; name: string; email: string };
  organizerName: string;
  organizerEmail: string;
  projectTitle: string;
}) {
  const { creator, organizerName, organizerEmail, projectTitle } = params;

  if (!(await isNotificationCategoryEnabled(prisma, creator.id, "creator", "file_password_request"))) return;

  await sendEmail({
    to: (await getNotificationEmail(prisma, creator.id, "creator")) ?? creator.email,
    subject: `Password Requested — "${projectTitle}"`,
    html: filePasswordRequestedEmail({ creatorName: creator.name, organizerName, organizerEmail, projectTitle }),
  });
}
