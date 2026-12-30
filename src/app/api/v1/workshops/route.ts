import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { PUBLIC_WORKSHOP_STATUSES } from "@/lib/workshops/constants";
import { computeTicketSoldMap, serializeWorkshopPublic } from "@/lib/workshops/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const audience = url.searchParams.get("audience")?.trim();
  const category = url.searchParams.get("category")?.trim();
  const format = url.searchParams.get("format")?.trim();
  const mode = url.searchParams.get("mode")?.trim();
  const skillLevel = url.searchParams.get("skillLevel")?.trim();
  const q = url.searchParams.get("q")?.trim();

  const where: Record<string, unknown> = {
    status: { in: [...PUBLIC_WORKSHOP_STATUSES] },
  };
  if (audience === "creator" || audience === "organizer") {
    where.targetAudience = { in: [audience, "all"] };
  }
  if (category) where.category = category;
  if (format) where.formatType = format;
  if (mode) where.mode = mode;
  if (skillLevel) where.skillLevel = skillLevel;
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { subject: { contains: q, mode: "insensitive" } },
      { category: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }

  const workshops = await prisma.workshop.findMany({
    where,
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
    orderBy: [{ startAt: "asc" }, { createdAt: "desc" }],
    take: 60,
  });

  const data = await Promise.all(
    workshops.map(async (ws) => {
      const [soldMap, reviewAgg] = await Promise.all([
        computeTicketSoldMap(prisma, ws.id),
        prisma.workshopReview.aggregate({
          where: { workshopId: ws.id, isHidden: false },
          _count: { _all: true },
          _avg: { rating: true },
        }),
      ]);
      return serializeWorkshopPublic(ws, soldMap, {
        count: reviewAgg._count._all,
        avgRating: reviewAgg._avg.rating ? Number(reviewAgg._avg.rating.toFixed(1)) : null,
      });
    })
  );

  return NextResponse.json({ data });
}
