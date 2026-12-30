import { NextResponse } from "next/server";
import { z } from "zod";
import { headers } from "next/headers";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { getRefundCutoffConfig } from "@/lib/server/protection-fee";
import { createNotification } from "@/lib/notifications";
import { isNotificationCategoryEnabled, getNotificationEmail } from "@/lib/notification-preferences";
import { sendEmail } from "@/lib/email";
import { adminAlertEmail } from "@/lib/email-templates";
import { isRefundRequestConflict } from "@/lib/server/refund-gateway";
import { logRefundRequested, requestMeta } from "@/lib/activity-log";
import { lastDeadlineOf, isPastDeadline } from "@/lib/server/submission-deadline";

const bodySchema = z.object({ reason: z.string().nullable().optional() });

// Creator-initiated withdrawal request — two-stage, like ticket cancellations:
// creator → organizer ("Withdraw Accept & Refund", organizer/submissions/[id]/
// withdraw-accept) → admin (final confirmation + refund). Does NOT flip submissionStatus:
// the submission stays exactly as it is, and stays fully accessible to the
// organizer, until the admin actually resolves the request.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, creatorId, error } = await requireCreatorAccess("submissions", "manage");
  if (error) return error;

  const { id } = await params;
  const submission = await prisma.submission.findUnique({ where: { id }, include: { project: { select: { title: true } }, festival: { select: { submissionCloseDate: true, deadlines: { select: { date: true } } } } } });
  if (!submission || submission.creatorId !== creatorId!) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Submission not found." } }, { status: 404 });
  }
  if (submission.submissionStatus === "Withdrawn" || submission.submissionStatus === "Disqualified") {
    return NextResponse.json(
      { error: { code: "CONFLICT", message: "This submission cannot be withdrawn." } },
      { status: 409 },
    );
  }
  // No withdrawals once the festival's last deadline has passed.
  if (isPastDeadline(lastDeadlineOf(submission.festival, submission.deadlineAt))) {
    return NextResponse.json(
      { error: { code: "DEADLINE_PASSED", message: "The last deadline has passed, so this submission can no longer be withdrawn." } },
      { status: 409 },
    );
  }
  const existing = await prisma.refundRequest.findFirst({
    where: { entityType: "Submission", entityId: id, status: { in: ["pending_organizer", "pending_admin"] } },
  });
  if (existing) {
    return NextResponse.json(
      { error: { code: "REQUEST_PENDING", message: "You already have a withdrawal request pending review." } },
      { status: 409 },
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  const reason = parsed.success ? parsed.data.reason?.trim() || null : null;

  const totalPaid = Number(submission.totalPaid);
  let requestedAmount = 0;
  if (totalPaid > 0) {
    const cutoffs = await getRefundCutoffConfig(prisma);
    const rate = submission.submissionProtection ? 1 : cutoffs.submissionNonProtectedRefundPct / 100;
    requestedAmount = Math.round(totalPaid * rate * 100) / 100;
  }

  try {
    await prisma.refundRequest.create({
      data: {
        entityType: "Submission",
        entityId: id,
        requestedById: session!.user.id,
        requestedByRole: "creator",
        reason,
        requestedAmount,
        currency: submission.currency,
        gateway: totalPaid > 0 ? submission.paidVia : null,
        status: "pending_organizer",
        organizerId: submission.organizerId,
      },
    });
    await logRefundRequested(prisma, {
      actor: { id: session!.user.id, role: "creator", name: session!.user.name, email: session!.user.email },
      entityType: "Submission",
      entityId: id,
      amount: requestedAmount,
      currency: submission.currency,
      gateway: totalPaid > 0 ? submission.paidVia : null,
      reason,
      request: requestMeta(await headers()),
    }).catch((err) => console.error("Failed to log refund.request:", err));
  } catch (err) {
    // The findFirst check above is racy (TOCTOU) — e.g. the organizer filing
    // their own withdrawal request for this same submission at nearly the
    // same moment. The partial unique index on refund_request is the real
    // guard.
    if (isRefundRequestConflict(err)) {
      return NextResponse.json(
        { error: { code: "REQUEST_PENDING", message: "A withdrawal request for this submission is already pending review." } },
        { status: 409 },
      );
    }
    throw err;
  }

  const title = "Submission Withdrawal Requested";
  const body = `A creator requested to withdraw their submission of "${submission.project.title}" (tracking ${submission.trackingCode ?? submission.trackingNumber}). Please review it and accept or ignore it before the last deadline.`;

  await createNotification(prisma, {
    userId: submission.organizerId,
    source: "System",
    title,
    body,
    audience: "organizer",
    category: "withdrawn_notification",
  });

  if (await isNotificationCategoryEnabled(prisma, submission.organizerId, "organizer", "withdrawn_notification")) {
    const organizer = await prisma.user.findUnique({ where: { id: submission.organizerId }, select: { email: true } });
    if (organizer?.email) {
      await sendEmail({
        to: (await getNotificationEmail(prisma, submission.organizerId, "organizer")) ?? organizer.email,
        subject: title,
        html: adminAlertEmail({ title, body }),
      }).catch((err) => console.error("Failed to send withdrawal-requested email:", err));
    }
  }

  return NextResponse.json({ data: { id, status: "pending_organizer" } });
}
