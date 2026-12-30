import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { getPlatformSettings } from "@/lib/platform-settings";
import { jsonMedia } from "@/lib/media-externalize";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const audienceParam = searchParams.get("audience");
  const audience = audienceParam === "organizer" ? "organizer" : "creator";

  const [categories, services, settings] = await Promise.all([
    prisma.serviceCategory.findMany({
      where: { audience: { in: [audience, "both"] } },
      orderBy: { order: "asc" },
    }),
    prisma.service.findMany({
      where: { active: true, audience: { in: [audience, "both"] } },
      orderBy: { order: "asc" },
    }),
    getPlatformSettings(prisma),
  ]);

  const categoryIdsWithServices = new Set(services.map((s) => s.categoryId));

  return jsonMedia({
    data: {
      currency: settings.marketingCatalogCurrency,
      categories: categories
        .filter((c) => categoryIdsWithServices.has(c.id))
        .map((c) => ({
          id: c.id,
          key: c.key,
          label: c.label,
          description: c.description,
          iconName: c.iconName,
          color: c.color,
          count: services.filter((s) => s.categoryId === c.id).length,
        })),
      services: services.map((s) => ({
        id: s.id,
        slug: s.slug,
        categoryId: s.categoryId,
        title: s.title,
        tagline: s.tagline,
        description: s.description,
        deliverables: s.deliverables,
        turnaround: s.turnaround,
        priceFrom: s.priceFrom,
        color: s.color,
        imageUrl: s.imageUrl,
        recommended: s.recommended,
      })),
    },
  });
}
