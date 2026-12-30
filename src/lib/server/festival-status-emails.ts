import { prisma } from "@/lib/auth";
import { substituteVariables, sendBroadcastEmail } from "@/lib/server/broadcast-email";
import { EMAIL_REASON } from "@/lib/email-templates";
import { DEFAULT_SELECTION_TEMPLATES, DEFAULT_SUBMISSION_TEMPLATES } from "@/lib/festival-email-defaults";
import { isNotificationCategoryEnabled, getNotificationEmail } from "@/lib/notification-preferences";

// Maps the email-template category ("selection"/"submission") to the
// creator Notifications-panel toggle that should gate it: a selection-status
// change is the "Judging Status Updates" toggle (same key the judge routes
// use), while a submission-status change (accepted/rejected/shortlisted) is
// the "Submission Status Updates" toggle.
function notificationCategoryFor(category: FestivalEmailCategory): string {
  return category === "selection" ? "judging_status" : "submission_status";
}

export type FestivalEmailCategory = "selection" | "submission";

export async function getEffectiveFestivalTemplate(organizerId: string, category: FestivalEmailCategory, status: string) {
  const saved = await prisma.festivalEmailTemplate.findUnique({
    where: { organizerId_category_status: { organizerId, category, status } },
  });
  if (saved) return { subject: saved.subject, bodyHtml: saved.bodyHtml, autoSend: saved.autoSend };

  const defaults = category === "selection" ? DEFAULT_SELECTION_TEMPLATES : DEFAULT_SUBMISSION_TEMPLATES;
  const fallback = defaults.find((t) => t.status === status);
  if (!fallback) return null;
  return { subject: fallback.subject, bodyHtml: fallback.bodyHtml, autoSend: fallback.autoSend };
}

type SubmissionForEmail = {
  id: string;
  creatorId: string;
  festivalId: string;
  organizerId: string;
  categoryId: string;
};

// Sends the given category's status email for one submission right now
// (used by both the immediate auto-send path and manual/batch sends), then
// stamps the idempotency-tracking column so nothing double-sends. Returns
// false for an opt-out or a submission whose status or ownership changed.
export async function sendFestivalStatusEmail(params: {
  submission: SubmissionForEmail;
  category: FestivalEmailCategory;
  status: string;
  subject: string;
  bodyHtml: string;
}): Promise<boolean> {
  const { submission, category, status, subject, bodyHtml } = params;

  const target = {
    id: submission.id,
    organizerId: submission.organizerId,
    creatorId: submission.creatorId,
    festivalId: submission.festivalId,
    festival: { organizerId: submission.organizerId },
    ...(category === "selection"
      ? { selectionStatus: status, submissionStatus: { notIn: ["Withdrawn", "Disqualified"] } }
      : { submissionStatus: status }),
  };
  const full = await prisma.submission.findFirst({
    where: target,
    include: {
      creator: { select: { name: true, email: true } },
      project: { select: { title: true } },
      category: { select: { name: true } },
      festival: { select: { name: true, eventStartDate: true } },
    },
  });
  if (!full) return false;

  const enabled = await isNotificationCategoryEnabled(prisma, full.creatorId, "creator", notificationCategoryFor(category));
  if (enabled) {
    const vars = {
      "[Filmmaker Name]": full.creator.name,
      "[Project Title]": full.project.title,
      "[Category Name]": full.category.name,
      "[Festival Name]": full.festival.name,
      "[Festival Year]": String((full.festival.eventStartDate ?? new Date()).getFullYear()),
    };

    await sendBroadcastEmail({
      to: (await getNotificationEmail(prisma, submission.creatorId, "creator")) ?? full.creator.email,
      subject: substituteVariables(subject, vars),
      bodyHtml: substituteVariables(bodyHtml, vars, "html"),
      festivalName: full.festival.name,
      festivalId: submission.festivalId,
      footerReason: EMAIL_REASON.submission,
    });
  }

  // Mark an opt-out as handled so scheduled jobs do not repeatedly queue it.
  await prisma.submission.updateMany({
    where: target,
    data: category === "selection" ? { selectionEmailSentForStatus: status } : { submissionEmailSentForStatus: status },
  });

  return enabled;
}

// Called from the organizer submissions PATCH route right after a
// selection/submission status change. Submission-status emails always send
// immediately when autoSend is on; selection-status emails respect the
// festival's resultNotifyMode — "immediately" sends now, "on-date" leaves
// the tracking column stale so the festival-result-emails cron sweep picks
// it up once Festival.resultPublishDate arrives.
export async function handleSubmissionStatusChange(params: {
  submission: SubmissionForEmail & { resultNotifyMode?: string };
  organizerId: string;
  festivalResultNotifyMode: string;
  selectionStatus?: { previous: string; next: string };
  submissionStatus?: { previous: string; next: string };
}) {
  const { submission, organizerId, festivalResultNotifyMode, selectionStatus, submissionStatus } = params;

  if (submissionStatus && submissionStatus.next !== submissionStatus.previous) {
    const template = await getEffectiveFestivalTemplate(organizerId, "submission", submissionStatus.next);
    if (template?.autoSend) {
      await sendFestivalStatusEmail({
        submission,
        category: "submission",
        status: submissionStatus.next,
        subject: template.subject,
        bodyHtml: template.bodyHtml,
      }).catch((err) => console.error("Failed to send submission-status email", err));
    }
  }

  if (selectionStatus && selectionStatus.next !== selectionStatus.previous && festivalResultNotifyMode === "immediately") {
    const template = await getEffectiveFestivalTemplate(organizerId, "selection", selectionStatus.next);
    if (template?.autoSend) {
      await sendFestivalStatusEmail({
        submission,
        category: "selection",
        status: selectionStatus.next,
        subject: template.subject,
        bodyHtml: template.bodyHtml,
      }).catch((err) => console.error("Failed to send selection-status email", err));
    }
  }
  // resultNotifyMode === "on-date": intentionally not sent here — the
  // selectionEmailSentForStatus column is now stale (still holds the old
  // status, or null), so runFestivalResultEmailSweep will pick it up once
  // resultPublishDate arrives.
}
