import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { getPlatformSettings } from "@/lib/platform-settings";

// Public catalog read — both dashboards list from here, filtered by role so
// a "creator"-only or "organizer"-only service never shows in the other
// dashboard. Inactive services (admin toggled off) never show either.
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const role = searchParams.get("role");
  if (role !== "creator" && role !== "organizer") {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "role must be creator or organizer." } }, { status: 400 });
  }

  const [services, categories, settings] = await Promise.all([
    prisma.marketingService.findMany({
      where: { isActive: true, targetRole: { in: [role, "both"] } },
      orderBy: [{ category: "asc" }, { sortOrder: "asc" }],
    }),
    prisma.marketingServiceCategory.findMany({ orderBy: { order: "asc" } }),
    getPlatformSettings(prisma),
  ]);

  return NextResponse.json({ data: { services, categories, currency: settings.marketingCatalogCurrency } });
}
