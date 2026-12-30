import { prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { verificationApprovedEmail, verificationRejectedEmail, accountSuspendedEmail, accountUnsuspendedEmail } from "@/lib/email-templates";
import { getSiteUrl } from "@/lib/site-url";
import { isNotificationCategoryEnabled, getNotificationEmail } from "@/lib/notification-preferences";

export async function sendVerificationDecisionEmail(params: {
  accountLabel: "creator" | "organizer";
  status: "approved" | "rejected";
  user: { id: string; name: string; email: string };
  reviewNote?: string | null;
}) {
  const { accountLabel, status, user, reviewNote } = params;
  if (!(await isNotificationCategoryEnabled(prisma, user.id, accountLabel, "verification_status"))) return;
  const dashboardUrl = `${getSiteUrl()}/${accountLabel}-dashboard`;

  await sendEmail({
    to: (await getNotificationEmail(prisma, user.id, accountLabel)) ?? user.email,
    subject: status === "approved" ? "Your verification has been approved" : "Your verification was not approved",
    html:
      status === "approved"
        ? verificationApprovedEmail({ name: user.name, accountLabel, reviewNote: reviewNote ?? undefined, dashboardUrl })
        : verificationRejectedEmail({ name: user.name, accountLabel, reviewNote: reviewNote ?? undefined, dashboardUrl }),
  });
}

export async function sendAccountSuspensionEmail(params: {
  accountLabel: "creator" | "organizer" | "account";
  suspended: boolean;
  user: { name: string; email: string };
  reason?: string | null;
}) {
  const { accountLabel, suspended, user, reason } = params;
  const dashboardUrl = `${getSiteUrl()}/${accountLabel === "account" ? "" : `${accountLabel}-dashboard`}`;

  await sendEmail({
    to: user.email,
    subject: suspended ? "Your BoxOfficeZone account has been suspended" : "Your BoxOfficeZone account has been reinstated",
    html: suspended
      ? accountSuspendedEmail({ name: user.name, accountLabel, reason: reason ?? undefined })
      : accountUnsuspendedEmail({ name: user.name, accountLabel, dashboardUrl: dashboardUrl || getSiteUrl() }),
  });
}
