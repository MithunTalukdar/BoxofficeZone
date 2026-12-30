import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { prisma } from "@/lib/auth";
import { requireOrganizer } from "@/lib/organizer-auth";
import { createNotification } from "@/lib/notifications";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { lastDeadlineOf, isPastDeadline } from "@/lib/server/submission-deadline";

// Organizer's first-stage approval of a creator's withdrawal request
// ("Withdraw Accept & Refund"). It only forwards the request to the admin
// (pending_organizer → pending_admin) — nothing is refunded and the
// submission's statuses don't change here. The admin's approval
// (admin/refund-requests/[id]/route.ts) is what issues the refund and sets
// submissionStatus = "Withdrawn" / selectionStatus = "Undecided".
// Same two-stage shape as the ticket cancellation flow.
export async function PATCH(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const { id } = await params;
  const submission = await prisma.submission.findUnique({ where: { id }, include: { project: { select: { title: true } }, festival: { select: { submissionCloseDate: true, deadlines: { select: { date: true } } } } } });
  if (!submission || submission.organizerId !== session!.user.id) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Submission not found." } }, { status: 404 });
  }
  if (submission.submissionStatus === "Withdrawn" || submission.submissionStatus === "Disqualified") {
    return NextResponse.json({ error: { code: "CONFLICT", message: "This submission cannot be withdrawn." } }, { status: 409 });
  }
  // Not acceptable once the festival's last deadline has passed.
  if (isPastDeadline(lastDeadlineOf(submission.festival, submission.deadlineAt))) {
    return NextResponse.json(
      { error: { code: "DEADLINE_PASSED", message: "The last deadline has passed, so this withdrawal can no longer be accepted." } },
      { status: 409 },
    );
  }

  const refundRequest = await prisma.refundRequest.findFirst({
    where: { entityType: "Submission", entityId: id, status: "pending_organizer" },
  });
  if (!refundRequest) {
    return NextResponse.json(
      { error: { code: "NO_PENDING_REQUEST", message: "There's no withdrawal request waiting for your acceptance." } },
      { status: 409 },
    );
  }

  // Compare-and-set so a double click can't be processed twice.
  const { count } = await prisma.refundRequest.updateMany({
    where: { id: refundRequest.id, status: "pending_organizer" },
    data: { status: "pending_admin", organizerDecisionAt: new Date(), organizerDecisionById: session!.user.id },
  });
  if (count === 0) {
    return NextResponse.json(
      { error: { code: "NO_PENDING_REQUEST", message: "This request has already been reviewed." } },
      { status: 409 },
    );
  }

  await logActivity(prisma, {
    action: "refund.organizer_approve",
    actor: { id: session!.user.id, role: "organizer", name: session!.user.name, email: session!.user.email },
    entityType: "Submission",
    entityId: id,
    summary: `${session!.user.name} accepted a withdrawal request for "${submission.project.title}" and forwarded it to admin.`,
    metadata: { refundRequestId: refundRequest.id },
    request: requestMeta(await headers()),
  }).catch((err) => console.error("Failed to log refund.organizer_approve:", err));

  await createNotification(prisma, {
    userId: submission.creatorId,
    source: "System",
    title: "Withdrawal Accepted by Organizer",
    body: `The organizer accepted your withdrawal request for "${submission.project.title}". It's now waiting for final admin confirmation, after which your refund will be issued.`,
    audience: "creator",
  });

  return NextResponse.json({ data: { id, withdrawalStatus: "pending_admin" } });
}
