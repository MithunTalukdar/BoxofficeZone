import { applyTicketAvailability } from "@/lib/server/card-availability";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { mapFestival } from "@/lib/festival-mapper";
import { FESTIVAL_PUBLIC_INCLUDE, LISTED_FESTIVAL_WHERE } from "@/lib/server/public-festivals";

const RECOMMENDATION_LIMIT = 3;

export async function GET() {
  const { creatorId, error } = await requireCreatorAccess("submissions", "view");
  if (error) return error;

  const favoriteRows = await prisma.creatorFavorite.findMany({
    where: { creatorId: creatorId!, festival: LISTED_FESTIVAL_WHERE },
    include: { festival: { include: FESTIVAL_PUBLIC_INCLUDE } },
    orderBy: { createdAt: "desc" },
  });
  const favoriteIds = new Set(favoriteRows.map((r) => r.festivalId));

  const candidates = await prisma.festival.findMany({
    where: { ...LISTED_FESTIVAL_WHERE, id: { notIn: [...favoriteIds] } },
    include: FESTIVAL_PUBLIC_INCLUDE,
    orderBy: [{ isOnHome: "desc" }, { createdAt: "desc" }],
    take: RECOMMENDATION_LIMIT,
  });

  await applyTicketAvailability(prisma, [...favoriteRows.map((row) => row.festival), ...candidates]);
  return NextResponse.json({
    data: {
      favorites: favoriteRows.map((r) => mapFestival(r.festival)),
      recommendations: candidates.map((f) => mapFestival(f)),
    },
  });
}
