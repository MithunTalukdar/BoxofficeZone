import { hasConfiguredDatabase } from "@/lib/db-configured";
import { prisma } from "@/lib/auth";
import { getPlatformSettings } from "@/lib/platform-settings";

export type BrandLogo = {
  id: string;
  name: string;
  image: string;
  link: string | null;
};

export async function getHomeBrandLogos(): Promise<BrandLogo[]> {
  if (!hasConfiguredDatabase()) return [];
  try {
    const settings = await getPlatformSettings(prisma);
    if (!settings.showBrandMarqueeSection) return [];

    const rows = await prisma.brandLogo.findMany({
      where: { isOnHome: true },
      orderBy: { order: "asc" },
    });
    return rows.map((r) => ({ id: r.id, name: r.name, image: r.image, link: r.link }));
  } catch {
    return [];
  }
}
