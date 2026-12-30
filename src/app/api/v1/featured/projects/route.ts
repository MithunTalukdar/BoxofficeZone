import { hasConfiguredDatabase } from "@/lib/db-configured";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { jsonMedia } from "@/lib/media-externalize";

// Powers the "Featured Project" spotlight on the organizer dashboard —
// admin-curated (see /api/v1/admin/featured/projects), capped at 6, only
// showing entries whose optional schedule window currently includes "now".
export async function GET() {
  if (!hasConfiguredDatabase()) return jsonMedia({ data: [] });
  const now = new Date();

  const featured = await prisma.featuredProject.findMany({
    where: {
      project: { visibility: "public", suspended: false, creator: { suspended: false, deletionScheduledAt: null } },
      AND: [
        { OR: [{ startAt: null }, { startAt: { lte: now } }] },
        { OR: [{ endAt: null }, { endAt: { gte: now } }] },
      ],
    },
    include: {
      project: { select: { id: true, title: true, slug: true, coverImage: true } },
    },
    orderBy: { sortOrder: "asc" },
    take: 6,
  });

  return jsonMedia({
    data: featured.map((f) => ({
      id: f.project.id,
      name: f.project.title,
      slug: f.project.slug,
      poster: f.project.coverImage,
    })),
  });
}
