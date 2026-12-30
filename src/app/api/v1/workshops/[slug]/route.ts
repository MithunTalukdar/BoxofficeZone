import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { PUBLIC_WORKSHOP_STATUSES } from "@/lib/workshops/constants";
import { computeTicketSoldMap, getSessionUser, serializeWorkshopPublic } from "@/lib/workshops/server";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const workshop = await prisma.workshop.findUnique({
    where: { slug },
    include: {
      provider: {
        select: {
          id: true,
          displayName: true,
          providerType: true,
          designation: true,
          bio: true,
          profileImage: true,
          websiteUrl: true,
          verificationStatus: true,
        },
      },
      sessions: { orderBy: { sortOrder: "asc" } },
      ticketTypes: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!workshop) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Workshop not found." } }, { status: 404 });
  }

  const isPublic = (PUBLIC_WORKSHOP_STATUSES as readonly string[]).includes(workshop.status);
  if (!isPublic) {
    const user = await getSessionUser();
    if (!user || (!user.isAdmin && workshop.organizerUserId !== user.id)) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Workshop not found." } }, { status: 404 });
    }
  }

  const [soldMap, reviews] = await Promise.all([
    computeTicketSoldMap(prisma, workshop.id),
    prisma.workshopReview.findMany({
      where: { workshopId: workshop.id, isHidden: false },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: {
        id: true,
        authorName: true,
        rating: true,
        comment: true,
        isVerifiedAttendee: true,
        createdAt: true,
      },
    }),
  ]);

  const avgRating =
    reviews.length > 0
      ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1))
      : null;

  return NextResponse.json({
    data: {
      workshop: serializeWorkshopPublic(workshop, soldMap, { count: reviews.length, avgRating }),
      reviews: reviews.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
    },
  });
}
