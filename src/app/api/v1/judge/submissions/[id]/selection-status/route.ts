import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireJudge } from "@/lib/judge-auth";
import { SELECTION_STATUSES } from "@/lib/submission-statuses";
import { createNotification } from "@/lib/notifications";
import { handleSubmissionStatusChange } from "@/lib/server/festival-status-emails";
import { normalizeSelectionStatusLabel } from "@/lib/submission-status";
import { checkCertificateAutoIssuance } from "@/lib/server/certificate-issuance";

const bodySchema = z.object({
  selectionStatus: z.enum(SELECTION_STATUSES),
});

// Judge-facing selection-status change, gated on Judge.canChangeSelectionStatus.
// Deliberately never touches prize fields — awarding a prize stays
// organizer-only via /api/v1/organizer/submissions/[id]/award-prize
// regardless of who flips the status.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { judge, error } = await requireJudge();
  if (error) return error;

  if (!judge!.canChangeSelectionStatus) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "You don't have permission to change selection status." } }, { status: 403 });
  }

  const { id } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const submission = await prisma.submission.findUnique({ where: { id }, include: { project: { select: { title: true } }, festival: { select: { name: true, resultNotifyMode: true } } } });
  if (!submission || submission.judgeId !== judge!.id) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Submission not found." } }, { status: 404 });
  }
  // Mirrors the organizer-side withdrawal lock (organizer/submissions/[id]/route.ts) —
  // a judge assigned before the withdrawal shouldn't be able to change its status after.
  if (submission.submissionStatus === "Withdrawn") {
    return NextResponse.json(
      { error: { code: "WITHDRAWN", message: "This submission was withdrawn and can no longer be modified." } },
      { status: 409 },
    );
  }
  // Disqualified is final as well — same rule as the organizer route.
  if (submission.submissionStatus === "Disqualified") {
    return NextResponse.json(
      { error: { code: "CONFLICT", message: "Cannot change status once Disqualified." } },
      { status: 409 },
    );
  }

  const updated = await prisma.submission.update({
    where: { id },
    data: { selectionStatus: parsed.data.selectionStatus },
  });

  if (parsed.data.selectionStatus !== submission.selectionStatus) {
    const title = "Judging Status Updated";
    const body = `${submission.festival.name} updated the judging status of "${submission.project.title}" to ${normalizeSelectionStatusLabel(parsed.data.selectionStatus)}.`;
    // Same rule as the organizer's own status change: when the festival holds
    // results until its Notification Date ("on-date"), nothing about the new
    // status reaches the creator yet — neither the in-app alert nor the email.
    if (submission.festival.resultNotifyMode === "immediately") {
      await createNotification(prisma, {
        userId: submission.creatorId,
        source: "Festival",
        title,
        body,
        audience: "creator",
        category: "judging_status",
      });
    }
    // The email goes through the organizer's Festival Email Setup template
    // (auto-send on/off, on-date hold, creator's preferences + address).
    handleSubmissionStatusChange({
      submission: { id: updated.id, creatorId: updated.creatorId, festivalId: updated.festivalId, organizerId: updated.organizerId, categoryId: updated.categoryId },
      organizerId: updated.organizerId,
      festivalResultNotifyMode: submission.festival.resultNotifyMode,
      selectionStatus: { previous: submission.selectionStatus, next: updated.selectionStatus },
    }).catch((err) => console.error("Failed to send selection-status email", err));

    checkCertificateAutoIssuance({
      submissionId: updated.id,
      festivalId: submission.festivalId,
      selectionStatus: updated.selectionStatus,
    }).catch((err) => console.error("Failed to auto-issue certificate", err));
  }

  return NextResponse.json({ data: { id: updated.id, selectionStatus: updated.selectionStatus } });
}
