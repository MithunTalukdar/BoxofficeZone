import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizer } from "@/lib/organizer-auth";
import { getRefundCutoffConfig } from "@/lib/server/protection-fee";
import { createNotification } from "@/lib/notifications";
import { isRefundRequestConflict } from "@/lib/server/refund-gateway";
import { logRefundRequested, requestMeta } from "@/lib/activity-log";
import { headers } from "next/headers";

const bodySchema = z.object({ reason: z.string().min(1, "A reason is required.") });

// Organizer-initiated withdrawal — the organizer can't set submissionStatus
// to "Withdrawn" directly (see organizer/submissions/[id]/route.ts); this is
// the only path to it, and it only files a request. Nothing changes on
// either side (creator or organizer) until admin resolves it — see
// docs/refund-system-plan.md §5.2.
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const { id } = await params;
  const submission = await prisma.submission.findUnique({ where: { id } });
  if (!submission || submission.organizerId !== session!.user.id) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Submission not found." } }, { status: 404 });
  }
  if (submission.submissionStatus === "Withdrawn" || submission.submissionStatus === "Disqualified") {
    return NextResponse.json(
      { error: { code: "CONFLICT", message: "This submission cannot be withdrawn." } },
      { status: 409 },
    );
  }
  const existing = await prisma.refundRequest.findFirst({
    where: { entityType: "Submission", entityId: id, status: { in: ["pending_organizer", "pending_admin"] } },
  });
  if (existing) {
    return NextResponse.json(
      { error: { code: "REQUEST_PENDING", message: "A withdrawal request for this submission is already pending admin review." } },
      { status: 409 },
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "A reason is required." } }, { status: 400 });
  }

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
        requestedByRole: "organizer",
        reason: parsed.data.reason.trim(),
        requestedAmount,
        currency: submission.currency,
        gateway: totalPaid > 0 ? submission.paidVia : null,
        status: "pending_admin",
        organizerId: submission.organizerId,
      },
    });
    await logRefundRequested(prisma, {
      actor: { id: session!.user.id, role: "organizer", name: session!.user.name, email: session!.user.email },
      entityType: "Submission",
      entityId: id,
      amount: requestedAmount,
      currency: submission.currency,
      gateway: totalPaid > 0 ? submission.paidVia : null,
      reason: parsed.data.reason.trim(),
      request: requestMeta(await headers()),
    }).catch((err) => console.error("Failed to log refund.request:", err));
  } catch (err) {
    // The findFirst check above is racy (TOCTOU) — e.g. the creator filing
    // their own withdrawal request for this same submission at nearly the
    // same moment. The partial unique index on refund_request is the real
    // guard.
    if (isRefundRequestConflict(err)) {
      return NextResponse.json(
        { error: { code: "REQUEST_PENDING", message: "A withdrawal request for this submission is already pending admin review." } },
        { status: 409 },
      );
    }
    throw err;
  }

  await createNotification(prisma, {
    userId: submission.creatorId,
    source: "System",
    title: "Withdrawal Requested by Organizer",
    body: `The organizer requested to withdraw your submission (tracking ${submission.trackingCode ?? submission.trackingNumber}): "${parsed.data.reason.trim()}". This is now pending admin review.`,
    audience: "creator",
  });

  return NextResponse.json({ data: { id, status: "pending_admin" } });
}
