import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { getActiveReviewCriteria, sanitizeCategoryRatings } from "@/lib/server/review-criteria";
import { sendTestimonialSubmittedNotification } from "@/lib/server/review-emails";

const bodySchema = z.object({
  submissionId: z.string().min(1),
  text: z.string().min(1),
  visibility: z.enum(["public", "private", "anonymous"]).default("public"),
  overall: z.number().int().min(1).max(5),
  // Admin-configurable categories at submission time — see
  // /api/v1/review-criteria for the current active list.
  categoryRatings: z.record(z.string(), z.number()).default({}),
});

export async function POST(request: Request) {
  const { creatorId, creator, error } = await requireCreatorAccess("reviews", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const submission = await prisma.submission.findUnique({
    where: { id: parsed.data.submissionId },
    include: {
      review: true,
      project: { select: { title: true } },
      festival: { select: { name: true, organizer: { select: { id: true, name: true, email: true } } } },
    },
  });

  if (!submission || submission.creatorId !== creatorId!) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Submission not found." } }, { status: 404 });
  }
  if (submission.submissionStatus === "Withdrawn" || submission.selectionStatus === "Under Review") {
    return NextResponse.json(
      { error: { code: "NOT_ELIGIBLE", message: "A result must be announced before you can review this festival." } },
      { status: 400 },
    );
  }
  if (submission.review) {
    return NextResponse.json({ error: { code: "ALREADY_EXISTS", message: "You already reviewed this festival." } }, { status: 409 });
  }

  const activeCriteria = await getActiveReviewCriteria();
  const categoryRatings = sanitizeCategoryRatings(parsed.data.categoryRatings, activeCriteria);

  const review = await prisma.review.create({
    data: {
      submissionId: submission.id,
      creatorId: submission.creatorId,
      festivalId: submission.festivalId,
      text: parsed.data.text,
      visibility: parsed.data.visibility,
      overall: parsed.data.overall,
      categoryRatings,
    },
  });

  await sendTestimonialSubmittedNotification({
    review,
    organizer: submission.festival.organizer,
    creatorName: creator!.name,
    festivalName: submission.festival.name,
    projectTitle: submission.project.title,
  }).catch((err) => console.error("[reviews] testimonial notification failed:", err));

  return NextResponse.json({ data: { id: review.id } }, { status: 201 });
}
