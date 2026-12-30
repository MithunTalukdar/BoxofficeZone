import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";
import { createNotification } from "@/lib/notifications";
import { handleSubmissionStatusChange } from "@/lib/server/festival-status-emails";
import { logActivity, requestMeta } from "@/lib/activity-log";

// The institute ID card a student creator attached to their submission. Only the festival's organizer
// (and admins, via the admin route) can see it. The organizer can accept it, or reject the submission
// because of it — which disqualifies the submission and tells the creator why.

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("submissions", "view");
  if (error) return error;
  const { id } = await params;

  const s = await prisma.submission.findUnique({
    where: { id },
    select: {
      organizerId: true, isStudentSubmission: true, studentIdImage: true, studentIdFilename: true,
      studentIdStatus: true, studentIdReviewNote: true, studentIdReviewedAt: true, submittedAt: true,
    },
  });
  if (!s || s.organizerId !== organizerId || !s.isStudentSubmission || !s.studentIdImage) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "No student ID on this submission." } }, { status: 404 });
  }
  return NextResponse.json({
    data: {
      image: s.studentIdImage,
      filename: s.studentIdFilename,
      status: s.studentIdStatus,
      note: s.studentIdReviewNote,
      reviewedAt: s.studentIdReviewedAt,
      submittedAt: s.submittedAt,
    },
  });
}

const reviewSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("accept") }),
  z.object({
    action: z.literal("reject"),
    note: z.string({ error: "Tell the creator why the ID was rejected." }).trim().min(3, "Tell the creator why the ID was rejected.").max(500),
  }),
]);

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, organizerId, error } = await requireOrganizerAccess("submissions", "manage");
  if (error) return error;
  const { id } = await params;

  const parsed = reviewSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Invalid request body." } },
      { status: 400 },
    );
  }

  const s = await prisma.submission.findUnique({
    where: { id },
    select: {
      id: true, organizerId: true, creatorId: true, festivalId: true, categoryId: true, isStudentSubmission: true,
      studentIdStatus: true, submissionStatus: true,
      project: { select: { title: true } },
      festival: { select: { name: true, resultNotifyMode: true } },
    },
  });
  if (!s || s.organizerId !== organizerId || !s.isStudentSubmission) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Student submission not found." } }, { status: 404 });
  }
  if (s.submissionStatus === "Withdrawn") {
    return NextResponse.json({ error: { code: "WITHDRAWN", message: "This submission was withdrawn and can no longer be modified." } }, { status: 409 });
  }
  if (s.studentIdStatus === "rejected") {
    return NextResponse.json({ error: { code: "CONFLICT", message: "This student ID was already rejected." } }, { status: 409 });
  }
  if (parsed.data.action === "accept" && s.submissionStatus === "Disqualified") {
    return NextResponse.json({ error: { code: "CONFLICT", message: "This submission is disqualified, so its student ID can't be accepted." } }, { status: 409 });
  }

  const now = new Date();
  const reject = parsed.data.action === "reject";
  const note = parsed.data.action === "reject" ? parsed.data.note : null;
  const statusNote = reject ? `Student ID rejected: ${note}` : undefined;

  const updated = await prisma.submission.update({
    where: { id },
    data: {
      studentIdStatus: reject ? "rejected" : "accepted",
      studentIdReviewNote: note,
      studentIdReviewedAt: now,
      ...(reject ? { submissionStatus: "Disqualified", statusNote } : {}),
    },
    select: { id: true, studentIdStatus: true, submissionStatus: true, statusNote: true },
  });

  await createNotification(prisma, {
    userId: s.creatorId,
    source: "Festival",
    title: reject ? "Student ID rejected" : "Student ID verified",
    body: reject
      ? `Your institute ID for "${s.project.title}" at ${s.festival.name} was not accepted: ${note} The submission has been disqualified.`
      : `Your institute ID for "${s.project.title}" at ${s.festival.name} was verified.`,
    audience: "creator",
    category: "submission_status",
  });

  if (reject) {
    handleSubmissionStatusChange({
      submission: { id: s.id, creatorId: s.creatorId, festivalId: s.festivalId, organizerId: organizerId!, categoryId: s.categoryId },
      organizerId: organizerId!,
      festivalResultNotifyMode: s.festival.resultNotifyMode,
      submissionStatus: { previous: s.submissionStatus, next: "Disqualified" },
    }).catch((err) => console.error("Failed to send submission status email", err));
  }

  await logActivity(prisma, {
    action: "submission.student_id_review",
    actor: { id: session!.user.id, role: "organizer", name: session!.user.name, email: session!.user.email },
    entityType: "Submission",
    entityId: id,
    summary: `${session!.user.name} ${reject ? "rejected" : "accepted"} the student ID on "${s.project.title}" at ${s.festival.name}.`,
    metadata: reject ? { note } : undefined,
    request: requestMeta(await headers()),
  });

  return NextResponse.json({
    data: {
      id: updated.id,
      studentIdStatus: updated.studentIdStatus,
      submissionStatus: updated.submissionStatus,
      statusNote: updated.statusNote ?? "",
    },
  });
}
