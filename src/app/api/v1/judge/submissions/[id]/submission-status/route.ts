import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireJudge } from "@/lib/judge-auth";
import { SUBMISSION_STATUSES } from "@/lib/submission-statuses";
import { createNotification } from "@/lib/notifications";
import { handleSubmissionStatusChange } from "@/lib/server/festival-status-emails";

// "Withdrawn" is deliberately excluded — same as the organizer route. Withdrawing
// carries a refund, so it only happens through the request → organizer accept →
// admin approval flow (see docs/refund-system-plan.md §5.2).
const JUDGE_SUBMISSION_STATUSES = SUBMISSION_STATUSES.filter((s) => s !== "Withdrawn") as unknown as ["In Consideration", "Disqualified"];

const bodySchema = z.object({
  submissionStatus: z.enum(JUDGE_SUBMISSION_STATUSES),
});

// Judge-facing submission-status change, gated on Judge.canChangeSubmissionStatus.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { judge, error } = await requireJudge();
  if (error) return error;

  if (!judge!.canChangeSubmissionStatus) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "You don't have permission to change submission status." } }, { status: 403 });
  }

  const { id } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const submission = await prisma.submission.findUnique({ where: { id }, include: { project: { select: { title: true } }, festival: { select: { name: true } } } });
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
    data: { submissionStatus: parsed.data.submissionStatus },
  });

  if (parsed.data.submissionStatus !== submission.submissionStatus) {
    const title = "Submission Status Updated";
    const body = `${submission.festival.name} updated the status of "${submission.project.title}" to ${parsed.data.submissionStatus}.`;
    await createNotification(prisma, {
      userId: submission.creatorId,
      source: "Festival",
      title,
      body,
      audience: "creator",
      category: "submission_status",
    });
    // Email goes through the organizer's Festival Email Setup template
    // (auto-send on/off, creator's preferences + notification address).
    handleSubmissionStatusChange({
      submission: { id: updated.id, creatorId: updated.creatorId, festivalId: updated.festivalId, organizerId: updated.organizerId, categoryId: updated.categoryId },
      organizerId: updated.organizerId,
      festivalResultNotifyMode: "immediately",
      submissionStatus: { previous: submission.submissionStatus, next: updated.submissionStatus },
    }).catch((err) => console.error("Failed to send submission-status email", err));
  }

  return NextResponse.json({ data: { id: updated.id, submissionStatus: updated.submissionStatus } });
}
