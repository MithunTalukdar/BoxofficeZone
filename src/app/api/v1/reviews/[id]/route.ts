import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { getActiveReviewCriteria, sanitizeCategoryRatings } from "@/lib/server/review-criteria";

const bodySchema = z.object({
  text: z.string().min(1).optional(),
  visibility: z.enum(["public", "private", "anonymous"]).optional(),
  overall: z.number().int().min(1).max(5).optional(),
  categoryRatings: z.record(z.string(), z.number()).optional(),
});

async function requireOwnedReview(id: string, userId: string) {
  const review = await prisma.review.findUnique({ where: { id } });
  if (!review || review.creatorId !== userId) return null;
  return review;
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { creatorId, error } = await requireCreatorAccess("reviews", "manage");
  if (error) return error;

  const { id } = await params;
  const review = await requireOwnedReview(id, creatorId!);
  if (!review) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Review not found." } }, { status: 404 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  let categoryRatings: Record<string, number> | undefined;
  if (parsed.data.categoryRatings !== undefined) {
    const activeCriteria = await getActiveReviewCriteria();
    categoryRatings = sanitizeCategoryRatings(parsed.data.categoryRatings, activeCriteria);
  }

  const updated = await prisma.review.update({
    where: { id },
    data: {
      text: parsed.data.text,
      visibility: parsed.data.visibility,
      overall: parsed.data.overall,
      ...(categoryRatings !== undefined ? { categoryRatings } : {}),
    },
  });

  return NextResponse.json({ data: { id: updated.id } });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { creatorId, error } = await requireCreatorAccess("reviews", "manage");
  if (error) return error;

  const { id } = await params;
  const review = await requireOwnedReview(id, creatorId!);
  if (!review) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Review not found." } }, { status: 404 });
  }

  await prisma.review.delete({ where: { id } });

  return NextResponse.json({ data: { id } });
}
