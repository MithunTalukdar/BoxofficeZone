import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { getSessionUser } from "@/lib/workshops/server";
import { workshopReviewSchema } from "@/lib/workshops/validation";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const ws = await prisma.workshop.findUnique({ where: { slug }, select: { id: true } });
  if (!ws) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Workshop not found." } }, { status: 404 });
  const reviews = await prisma.workshopReview.findMany({
    where: { workshopId: ws.id, isHidden: false },
    orderBy: { createdAt: "desc" },
    select: { id: true, authorName: true, rating: true, comment: true, isVerifiedAttendee: true, createdAt: true },
  });
  return NextResponse.json({ data: reviews.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })) });
}

export async function POST(req: Request, context: { params: Promise<{ slug: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in to submit a review." } }, { status: 401 });
  const { slug } = await context.params;
  const ws = await prisma.workshop.findUnique({ where: { slug }, select: { id: true } });
  if (!ws) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Workshop not found." } }, { status: 404 });

  const parsed = workshopReviewSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Rating (1–5) is required." } }, { status: 400 });
  }
  const hasBooking = await prisma.workshopBooking.findFirst({
    where: { workshopId: ws.id, OR: [{ userId: user.id }, ...(user.email ? [{ attendeeEmail: user.email.toLowerCase() }] : [])] },
    select: { id: true },
  });
  const review = await prisma.workshopReview.create({
    data: {
      workshopId: ws.id,
      userId: user.id,
      authorName: parsed.data.authorName || user.name || "Participant",
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      isVerifiedAttendee: Boolean(hasBooking),
    },
    select: { id: true, authorName: true, rating: true, comment: true, isVerifiedAttendee: true, createdAt: true },
  });
  return NextResponse.json({ data: { ...review, createdAt: review.createdAt.toISOString() } }, { status: 201 });
}
