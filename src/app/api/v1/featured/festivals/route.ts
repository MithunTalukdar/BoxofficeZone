import { hasConfiguredDatabase } from "@/lib/db-configured";
import { applyTicketAvailability } from "@/lib/server/card-availability";
import { FESTIVAL_PUBLIC_WHERE } from "@/lib/server/public-festivals";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";

// Powers the "Feature Festival" spotlight on the creator dashboard —
// admin-curated (see /api/v1/admin/featured/festivals), capped at 6, only
// showing entries whose optional schedule window currently includes "now".
export async function GET() {
  if (!hasConfiguredDatabase()) return NextResponse.json({ data: [] });
  const now = new Date();

  const featured = await prisma.featuredFestival.findMany({
    where: {
      festival: { ...FESTIVAL_PUBLIC_WHERE, visibility: "public" },
      AND: [
        { OR: [{ startAt: null }, { startAt: { lte: now } }] },
        { OR: [{ endAt: null }, { endAt: { gte: now } }] },
      ],
    },
    include: {
      festival: { select: { id: true, name: true, slug: true, logo: true, hasTickets: true } },
    },
    orderBy: { sortOrder: "asc" },
    take: 6,
  });

  await applyTicketAvailability(prisma, featured.map(row => row.festival), now);
  return NextResponse.json({
    data: featured.map((f) => ({
      id: f.festival.id,
      name: f.festival.name,
      slug: f.festival.slug,
      logo: f.festival.logo,
      hasTickets: f.festival.hasTickets,
    })),
  });
}
