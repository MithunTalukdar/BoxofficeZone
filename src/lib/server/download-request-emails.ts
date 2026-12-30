import { prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { downloadRequestApprovedEmail } from "@/lib/email-templates";
import { isNotificationCategoryEnabled, getNotificationEmail } from "@/lib/notification-preferences";
import { getSiteUrl } from "@/lib/site-url";

// The in-app "Download Request Updated" notification already fires for every
// status (Approved/Denied/Revoked) from the caller — this only covers the
// email, and only for the one outcome the "Download Request" toggle
// (src/app/organizer-dashboard/components/OrgNotificationsPanel.tsx)
// actually describes: the creator accepting the request.
export async function sendDownloadRequestApprovedEmail(params: {
  organizer: { id: string; name: string; email: string };
  creatorName: string;
  festivalName: string;
  projectTitle: string;
}) {
  const { organizer, creatorName, festivalName, projectTitle } = params;

  if (!(await isNotificationCategoryEnabled(prisma, organizer.id, "organizer", "download_request"))) return;

  const manageUrl = `${getSiteUrl()}/organizer-dashboard?section=download-approvals`;
  await sendEmail({
    to: (await getNotificationEmail(prisma, organizer.id, "organizer")) ?? organizer.email,
    subject: `Download Approved — "${projectTitle}"`,
    html: downloadRequestApprovedEmail({
      organizerName: organizer.name,
      creatorName,
      festivalName,
      projectTitle,
      manageUrl,
    }),
  });
}
