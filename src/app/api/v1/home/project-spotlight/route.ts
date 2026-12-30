import { hasConfiguredDatabase } from "@/lib/db-configured";
import { prisma } from "@/lib/auth";
import { jsonMedia } from "@/lib/media-externalize";

export async function GET() {
  if (!hasConfiguredDatabase()) return jsonMedia({ data: null });
  const now = new Date();

  const featured = await prisma.featuredProject.findFirst({
    where: {
      project: {
        visibility: "public",
        suspended: false,
        creator: { suspended: false, deletionScheduledAt: null },
      },
      AND: [
        { OR: [{ startAt: null }, { startAt: { lte: now } }] },
        { OR: [{ endAt: null }, { endAt: { gte: now } }] },
      ],
    },
    include: {
      project: {
        select: {
          id: true,
          slug: true,
          title: true,
          synopsis: true,
          coverImage: true,
          projectType: true,
          category: true,
          runtime: true,
          country: true,
          language: true,
          completionYear: true,
          genres: true,
          creator: { select: { name: true } },
        },
      },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  if (featured?.project) {
    const p = featured.project;
    return jsonMedia({
      data: {
        id: p.id,
        slug: p.slug,
        title: p.title,
        synopsis: p.synopsis ?? "",
        coverImage: p.coverImage,
        projectType: p.projectType ?? p.category ?? "Project",
        runtime: p.runtime,
        country: p.country,
        language: p.language,
        completionYear: p.completionYear,
        genres: p.genres.slice(0, 4),
        creatorName: p.creator?.name ?? "BoxOfficeZone Creator",
      },
    });
  }

  const fallback = await prisma.project.findFirst({
    where: {
      visibility: "public",
      suspended: false,
      coverImage: { not: null },
      creator: { suspended: false, deletionScheduledAt: null },
    },
    select: {
      id: true,
      slug: true,
      title: true,
      synopsis: true,
      coverImage: true,
      projectType: true,
      category: true,
      runtime: true,
      country: true,
      language: true,
      completionYear: true,
      genres: true,
      creator: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!fallback) return jsonMedia({ data: null });

  return jsonMedia({
    data: {
      id: fallback.id,
      slug: fallback.slug,
      title: fallback.title,
      synopsis: fallback.synopsis ?? "",
      coverImage: fallback.coverImage,
      projectType: fallback.projectType ?? fallback.category ?? "Project",
      runtime: fallback.runtime,
      country: fallback.country,
      language: fallback.language,
      completionYear: fallback.completionYear,
      genres: fallback.genres.slice(0, 4),
      creatorName: fallback.creator?.name ?? "BoxOfficeZone Creator",
    },
  });
}
