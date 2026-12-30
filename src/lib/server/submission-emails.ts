import { sendEmail } from "@/lib/email";
import { prisma } from "@/lib/auth";
import { isNotificationCategoryEnabledForEmail, resolveNotificationEmail } from "@/lib/notification-preferences";
import { submissionConfirmationEmail, newSubmissionReceivedEmail } from "@/lib/email-templates";
import { buildSubmissionInvoicePdf } from "@/lib/server/submission-invoice-pdf";
import { getSiteUrl } from "@/lib/site-url";
import { getCurrencySymbol } from "@/lib/currency";
import { trackingLabel } from "@/lib/tracking-code";
import type { Submission, Festival, FestivalCategory, Project, User } from "@/generated/prisma/client";

function fmtDate(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export function submissionInvoiceNumberFor(sub: Pick<Submission, "id">): string {
  return `INV-${sub.id.slice(-8).toUpperCase()}`;
}

export async function sendSubmissionEmails(params: {
  submission: Submission;
  project: Pick<Project, "title">;
  festival: Pick<Festival, "name" | "slug">;
  category: Pick<FestivalCategory, "name">;
  creator: Pick<User, "name" | "email">;
  organizer: Pick<User, "name" | "email">;
  tier: "Standard" | "Pro" | "Premium";
  // Individual discount components, broken out so each shows as its own
  // line on the invoice/emails — `submission.discountAmount` alone is just
  // their combined total and can't tell a coupon apart from an invitation.
  couponAmount?: number;
  invitationAmount?: number;
  invitationDiscountPercent?: number;
}) {
  const { submission, project, festival, category, creator, organizer, tier, couponAmount, invitationAmount, invitationDiscountPercent } = params;
  const submissionRef = trackingLabel(submission);
  const submittedDateLabel = fmtDate(submission.submittedAt);
  const amountPaid = Number(submission.totalPaid);

  const discountLines: { label: string; amount: number }[] = [];
  if (couponAmount && submission.discountCode) {
    discountLines.push({ label: `Discount Code (${submission.discountCode})`, amount: couponAmount });
  }
  if (invitationAmount && invitationDiscountPercent) {
    discountLines.push({ label: `Invitation Discount (${invitationDiscountPercent}%)`, amount: invitationAmount });
  }
  const subtotal = amountPaid + discountLines.reduce((s, d) => s + d.amount, 0);

  const invoicePdf = buildSubmissionInvoicePdf({
    invoiceNumber: submissionInvoiceNumberFor(submission),
    submissionRef,
    projectTitle: project.title,
    festivalName: festival.name,
    categoryName: category.name,
    tier,
    buyerName: creator.name,
    buyerEmail: creator.email,
    submittedDateLabel,
    subtotal,
    discounts: discountLines.length > 0 ? discountLines : undefined,
    amountPaid,
    currencySymbol: getCurrencySymbol(submission.currency),
  });

  const currencySymbol = getCurrencySymbol(submission.currency);
  const attachments = [{ filename: `${submissionInvoiceNumberFor(submission)}.pdf`, content: invoicePdf }];
  const creatorManageUrl = `${getSiteUrl()}/creator-dashboard?section=submissions`;
  const organizerManageUrl = `${getSiteUrl()}/organizer-dashboard?section=submissions`;

  // The creator's confirmation is a receipt and always goes out. The organizer's
  // "New Submission" mail follows their "New Submissions" toggle and notification address.
  const organizerWantsMail = await isNotificationCategoryEnabledForEmail(prisma, organizer.email, "organizer", "new_submissions");
  const organizerTo = organizerWantsMail ? await resolveNotificationEmail(prisma, organizer.email, "organizer") : null;

  await Promise.all([
    sendEmail({
      to: creator.email,
      subject: `Submission Confirmed — ${project.title} (${submissionRef})`,
      html: submissionConfirmationEmail({
        name: creator.name,
        projectTitle: project.title,
        festivalName: festival.name,
        categoryName: category.name,
        tier,
        submissionRef,
        amountPaid,
        currencySymbol,
        discountLines,
        submittedDateLabel,
        manageUrl: creatorManageUrl,
      }),
      attachments,
    }),
    organizerTo && sendEmail({
      to: organizerTo,
      subject: `New Submission — ${project.title} (${submissionRef})`,
      html: newSubmissionReceivedEmail({
        name: organizer.name,
        projectTitle: project.title,
        festivalName: festival.name,
        categoryName: category.name,
        tier,
        submissionRef,
        creatorName: creator.name,
        currencySymbol,
        discountLines,
        submittedDateLabel,
        manageUrl: organizerManageUrl,
      }),
      attachments,
    }),
  ]);
}
