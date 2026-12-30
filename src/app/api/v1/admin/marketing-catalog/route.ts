import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { getPlatformSettings } from "@/lib/platform-settings";
import { CURRENCY_LABELS, parseCurrencyCode } from "@/lib/currency";

export async function GET() {
  const { error } = await requireChannelPermission("marketing-catalog", "view");
  if (error) return error;

  const [categories, services, settings] = await Promise.all([
    prisma.marketingServiceCategory.findMany({ orderBy: { order: "asc" } }),
    prisma.marketingService.findMany({ orderBy: [{ category: "asc" }, { sortOrder: "asc" }] }),
    getPlatformSettings(prisma),
  ]);

  return NextResponse.json({ data: { categories, services, currency: settings.marketingCatalogCurrency } });
}

const currencyBodySchema = z.object({
  currency: z.enum(CURRENCY_LABELS).or(z.string().min(3).max(3)),
});

export async function PUT(req: Request) {
  const { error } = await requireChannelPermission("marketing-catalog", "edit");
  if (error) return error;

  const parsed = currencyBodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid currency." } }, { status: 400 });
  }
  const currency = parseCurrencyCode(parsed.data.currency);

  const updated = await prisma.platformSetting.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", marketingCatalogCurrency: currency },
    update: { marketingCatalogCurrency: currency },
    select: { marketingCatalogCurrency: true },
  });

  return NextResponse.json({ data: { currency: updated.marketingCatalogCurrency } });
}
