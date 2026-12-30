import type { PrismaClient, Prisma } from "@/generated/prisma/client";

type SettingsClient = PrismaClient | Prisma.TransactionClient;

export async function getPlatformSettings(client: SettingsClient) {
  const existing = await client.platformSetting.findUnique({ where: { id: "singleton" } });
  if (existing) return existing;
  return client.platformSetting.create({ data: { id: "singleton" } });
}
