import { hasConfiguredDatabase } from "@/lib/db-configured";
import { prisma } from "@/lib/auth";
import { getPlatformSettings } from "@/lib/platform-settings";
import { externalizeMedia } from "@/lib/media-externalize";

export type Partner = {
  id: string;
  name: string;
  image: string;
  link: string | null;
};

export type HomePartnersSection = {
  visible: boolean;
  partners: Partner[];
};

export async function getHomePartnersSection(): Promise<HomePartnersSection> {
  if (!hasConfiguredDatabase()) return { visible: true, partners: [] };
  try {
    const settings = await getPlatformSettings(prisma);
    if (!settings.showPartnersSection) return { visible: false, partners: [] };

    const rows = await prisma.partner.findMany({
      where: { isOnHome: true },
      orderBy: { order: "asc" },
    });
    return {
      visible: true,
      partners: externalizeMedia(rows.map((r) => ({ id: r.id, name: r.name, image: r.image, link: r.link }))),
    };
  } catch {
    return { visible: true, partners: [] };
  }
}

export async function getHomePartners(): Promise<Partner[]> {
  const { visible, partners } = await getHomePartnersSection();
  return visible ? partners : [];
}
