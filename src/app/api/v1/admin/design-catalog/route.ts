import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { getPlatformSettings } from "@/lib/platform-settings";

export async function GET() {
  const { error } = await requireChannelPermission("design-catalog", "view");
  if (error) return error;

  const [categories, services, settings] = await Promise.all([
    prisma.serviceCategory.findMany({ orderBy: { order: "asc" } }),
    prisma.service.findMany({ orderBy: { order: "asc" } }),
    getPlatformSettings(prisma),
  ]);

  return NextResponse.json({ data: { categories, services, currency: settings.marketingCatalogCurrency } });
}
