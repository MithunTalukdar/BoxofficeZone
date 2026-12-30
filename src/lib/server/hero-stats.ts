import type { PrismaClient, Prisma } from "@/generated/prisma/client";
import { getPlatformSettings } from "@/lib/platform-settings";
import { normalizeHeroStats, type HeroStatsConfig } from "@/lib/hero-stats";

type DbClient = PrismaClient | Prisma.TransactionClient;

export async function getHeroStats(db: DbClient): Promise<HeroStatsConfig> {
  const s = await getPlatformSettings(db);
  return normalizeHeroStats(s.heroStats);
}

export async function setHeroStats(db: DbClient, config: HeroStatsConfig) {
  const data = config as unknown as Prisma.InputJsonValue;
  return db.platformSetting.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", heroStats: data },
    update: { heroStats: data },
  });
}
