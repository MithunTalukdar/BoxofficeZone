import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireJudge } from "@/lib/judge-auth";
import { createNotification } from "@/lib/notifications";
import { isNotificationCategoryEnabled, getNotificationEmail } from "@/lib/notification-preferences";
import { sendEmail } from "@/lib/email";
import { adminAlertEmail } from "@/lib/email-templates";

const bodySchema = z.object({
  criteriaScores: z.record(z.string(), z.number().int().min(1).max(10)).optional().default({}),
  recommendation: z.string().max(100).nullable().optional(),
  customAnswers: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional().default({}),
  feedback: z.string().max(5000).optional().default(""),
});

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { judge, error } = await requireJudge();
  if (error) return error;

  const { id } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const submission = await prisma.submission.findUnique({ where: { id }, include: { project: { select: { title: true } } } });
  if (!submission || submission.judgeId !== judge!.id) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Submission not found." } }, { status: 404 });
  }
  // Mirrors the organizer-side withdrawal lock (organizer/submissions/[id]/route.ts) —
  // a judge assigned before the withdrawal shouldn't be able to score it after.
  if (submission.submissionStatus === "Withdrawn") {
    return NextResponse.json(
      { error: { code: "WITHDRAWN", message: "This submission was withdrawn and can no longer be scored." } },
      { status: 409 },
    );
  }

  const { criteriaScores, recommendation, customAnswers, feedback } = parsed.data;
  const criteriaValues = Object.values(criteriaScores);
  if (criteriaValues.length === 0) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "At least one criterion must be scored." } }, { status: 400 });
  }
  const overallScore = Math.round(criteriaValues.reduce((sum, v) => sum + v, 0) / criteriaValues.length);

  // A judge without note-taking permission can still score — feedback text
  // is silently dropped rather than rejecting the whole submission.
  const feedbackToSave = judge!.canAddNotes ? feedback : (submission.judgeFeedback ?? "");

  const updated = await prisma.submission.update({
    where: { id },
    data: {
      score: overallScore,
      judgeFeedback: feedbackToSave,
      criteriaScores,
      recommendation: recommendation ?? null,
      customAnswers,
      scoredAt: new Date(),
    },
  });

  const title = "Judge Evaluation Completed";
  const body = `${judge!.name} completed a scorecard review for "${submission.project.title}".`;
  await createNotification(prisma, {
    userId: submission.organizerId,
    source: "System",
    title,
    body,
    audience: "organizer",
    category: "judge_reviews",
  });
  if (await isNotificationCategoryEnabled(prisma, submission.organizerId, "organizer", "judge_reviews")) {
    const organizer = await prisma.user.findUnique({ where: { id: submission.organizerId }, select: { email: true } });
    if (organizer?.email) {
      await sendEmail({
        to: (await getNotificationEmail(prisma, submission.organizerId, "organizer")) ?? organizer.email,
        subject: title,
        html: adminAlertEmail({ title, body }),
      }).catch((err) => console.error("Failed to send judge-evaluation email:", err));
    }
  }

  return NextResponse.json({
    data: {
      id: updated.id,
      score: updated.score,
      judgeFeedback: updated.judgeFeedback,
      criteriaScores: updated.criteriaScores,
      recommendation: updated.recommendation,
      customAnswers: updated.customAnswers,
      scoredAt: updated.scoredAt,
    },
  });
}
