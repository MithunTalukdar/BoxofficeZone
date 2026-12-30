import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { isValidCtaUrl } from "@/lib/cta-url";

function isDashboard(v: string): v is "creator" | "organizer" {
  return v === "creator" || v === "organizer";
}

// Public read for the creator/organizer dashboard home carousel — separate
// from /api/v1/sponsorship-slots (the /projects and /festivals page
// placements). Returns only currently-active (permanent or within-window)
// entries, in admin-set order.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const dashboard = searchParams.get("dashboard") ?? "";
  if (!isDashboard(dashboard)) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid dashboard." } }, { status: 400 });
  }

  const now = new Date();
  const rows = await prisma.dashboardBanner.findMany({
    where: {
      dashboard,
      AND: [
        { OR: [{ startAt: null }, { startAt: { lte: now } }] },
        { OR: [{ endAt: null }, { endAt: { gte: now } }] },
      ],
    },
    orderBy: { sortOrder: "asc" },
    include: {
      project: { select: { slug: true, coverImage: true } },
      festival: { select: { slug: true, coverImage: true, logo: true } },
    },
  });

  const data = rows
    .map((r) => {
      const entityUrl = r.project ? `/projects/${r.project.slug}` : r.festival ? `/festivals/${r.festival.slug}` : null;
      if (!entityUrl) return null;
      const url = r.ctaUrl && isValidCtaUrl(r.ctaUrl) ? r.ctaUrl : entityUrl;
      return {
        id: r.id,
        badgeText: r.badgeText,
        title: r.title,
        subtitle: r.subtitle,
        metaText: r.metaText,
        metaHighlight: r.metaHighlight,
        // null = render no button.
        ctaText: r.ctaText.trim() || null,
        url,
        external: /^https?:\/\//i.test(url),
        image: r.imageOverride || r.project?.coverImage || r.festival?.logo || r.festival?.coverImage || null,
      };
    })
    .filter((r): r is NonNullable<typeof r> => !!r);

  return NextResponse.json({ data });
}
