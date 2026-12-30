import type { PrismaClient, Prisma } from "@/generated/prisma/client";
import { getPlatformSettings } from "@/lib/platform-settings";

type DbClient = PrismaClient | Prisma.TransactionClient;

export type PaymentProcessingConfig = { enabled: boolean; pct: number; flat: number };

export async function getPaymentProcessingConfig(db: DbClient): Promise<PaymentProcessingConfig> {
  const s = await getPlatformSettings(db);
  return {
    enabled: s.paymentProcessingEnabled,
    pct: Number(s.paymentProcessingPct),
    flat: Number(s.paymentProcessingFlat),
  };
}

export async function setPaymentProcessingConfig(db: DbClient, input: PaymentProcessingConfig) {
  return db.platformSetting.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", paymentProcessingEnabled: input.enabled, paymentProcessingPct: input.pct, paymentProcessingFlat: input.flat },
    update: { paymentProcessingEnabled: input.enabled, paymentProcessingPct: input.pct, paymentProcessingFlat: input.flat },
  });
}

// The payment-processor cost on `count` paid transactions totalling
// `grossAmount` — `pct` of the gross plus the flat charge per transaction.
// Returns 0 when the admin has switched payment processing off.
export function computeProcessingFee(grossAmount: number, count: number, cfg: PaymentProcessingConfig): number {
  if (!cfg.enabled) return 0;
  return Math.round((grossAmount * (cfg.pct / 100) + count * cfg.flat) * 100) / 100;
}
