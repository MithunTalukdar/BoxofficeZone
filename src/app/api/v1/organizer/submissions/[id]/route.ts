import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";
import { createNotification } from "@/lib/notifications";
import { handleSubmissionStatusChange } from "@/lib/server/festival-status-emails";
import { checkCertificateAutoIssuance } from "@/lib/server/certificate-issuance";

const SELECTION_STATUSES = [
  "Under Review", "Selected", "Not Selected", "Award/Prize Winner", "Nominee",
  "Finalist", "Semi-Finalist", "Quarter-Finalist", "Group Stage", "Honourable Mention", "Undecided",
] as const;
// "Withdrawn" is deliberately excluded — an organizer can no longer set it
// directly. Withdrawing now requires a reason + goes through admin approval
// (see organizer/submissions/[id]/withdraw-request/route.ts and
// docs/refund-system-plan.md §5.2) since it may carry a refund.
const SUBMISSION_STATUSES = ["In Consideration", "Disqualified"] as const;

const bodySchema = z.object({
  submissionStatus: z.enum(SUBMISSION_STATUSES).optional(),
  selectionStatus: z.enum(SELECTION_STATUSES).optional(),
  statusNote: z.string().optional(),
  judgeId: z.string().nullable().optional(),
  isArchived: z.boolean().optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("submissions", "manage");
  if (error) return error;

  const { id } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const submission = await prisma.submission.findUnique({ where: { id } });
  if (!submission || submission.organizerId !== organizerId) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Submission not found." } }, { status: 404 });
  }
  // Withdrawn is locked entirely — no field on this route can touch it
  // anymore (see docs/refund-system-plan.md §7's access lock). Disqualified
  // only blocks status changes, unrelated to this and unchanged.
  if (submission.submissionStatus === "Withdrawn") {
    return NextResponse.json(
      { error: { code: "WITHDRAWN", message: "This submission was withdrawn and can no longer be modified." } },
      { status: 409 },
    );
  }
  if (submission.submissionStatus === "Disqualified") {
    if (parsed.data.submissionStatus || parsed.data.selectionStatus) {
      return NextResponse.json(
        { error: { code: "CONFLICT", message: "Cannot change status once Disqualified." } },
        { status: 409 },
      );
    }
  }

  if (parsed.data.judgeId) {
    const judge = await prisma.judge.findUnique({ where: { id: parsed.data.judgeId } });
    if (!judge || judge.festivalId !== submission.festivalId) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Judge does not belong to this festival." } }, { status: 400 });
    }
  }

  const updated = await prisma.submission.update({
    where: { id },
    data: {
      ...(parsed.data.submissionStatus ? { submissionStatus: parsed.data.submissionStatus } : {}),
      ...(parsed.data.selectionStatus ? { selectionStatus: parsed.data.selectionStatus } : {}),
      ...(parsed.data.statusNote !== undefined ? { statusNote: parsed.data.statusNote } : {}),
      ...(parsed.data.judgeId !== undefined ? { judgeId: parsed.data.judgeId || null } : {}),
      ...(parsed.data.isArchived !== undefined ? { isArchived: parsed.data.isArchived } : {}),
    },
    include: { judge: true, festival: { select: { name: true, resultNotifyMode: true } } },
  });

  const selectionChanged = !!parsed.data.selectionStatus && parsed.data.selectionStatus !== submission.selectionStatus;
  const submissionChanged = !!parsed.data.submissionStatus && parsed.data.submissionStatus !== submission.submissionStatus;

  if (selectionChanged || submissionChanged) {
    // A selection-status change is held back (in-app alert included) while the
    // festival is set to notify only on its Notification Date; a submission-
    // status change (e.g. Disqualified) always notifies.
    const notifyNow = submissionChanged || updated.festival.resultNotifyMode === "immediately";
    if (notifyNow) {
      await createNotification(prisma, {
        userId: submission.creatorId,
        source: "Festival",
        title: "Submission Status Updated",
        body: `Your submission status at ${updated.festival.name} changed to ${submissionChanged ? updated.submissionStatus : updated.selectionStatus}.`,
        audience: "creator",
        category: "submission_status",
      });
    }

    handleSubmissionStatusChange({
      submission: { id: updated.id, creatorId: updated.creatorId, festivalId: updated.festivalId, organizerId: updated.organizerId, categoryId: updated.categoryId },
      organizerId: organizerId!,
      festivalResultNotifyMode: updated.festival.resultNotifyMode,
      ...(selectionChanged ? { selectionStatus: { previous: submission.selectionStatus, next: updated.selectionStatus } } : {}),
      ...(submissionChanged ? { submissionStatus: { previous: submission.submissionStatus, next: updated.submissionStatus } } : {}),
    }).catch((err) => console.error("Failed to send submission status email", err));
  }

  if (selectionChanged) {
    checkCertificateAutoIssuance({
      submissionId: updated.id,
      festivalId: updated.festivalId,
      selectionStatus: updated.selectionStatus,
    }).catch((err) => console.error("Failed to auto-issue certificate", err));
  }

  return NextResponse.json({
    data: {
      id: updated.id,
      submissionStatus: updated.submissionStatus,
      selectionStatus: updated.selectionStatus,
      statusNote: updated.statusNote ?? "",
      judgeAssigned: updated.judge?.name ?? "",
      judgeId: updated.judgeId ?? "",
      isArchived: updated.isArchived,
    },
  });
}
