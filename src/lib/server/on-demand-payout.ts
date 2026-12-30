import type { PrismaClient, Prisma } from "@/generated/prisma/client";
import { getPlatformSettings } from "@/lib/platform-settings";

type DbClient = PrismaClient | Prisma.TransactionClient;

// Fully independent from PaymentProcessingConfig — a per-transaction
// processor pass-through cost is a different thing from a self-service
// withdrawal fee, so each gets its own enabled toggle and admin card.
export type OnDemandPayoutConfig = { enabled: boolean; feePct: number };

export async function getOnDemandPayoutConfig(db: DbClient): Promise<OnDemandPayoutConfig> {
  const s = await getPlatformSettings(db);
  return { enabled: s.onDemandPayoutEnabled, feePct: Number(s.onDemandPayoutFeePct) };
}

export async function setOnDemandPayoutConfig(db: DbClient, input: OnDemandPayoutConfig) {
  return db.platformSetting.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", onDemandPayoutEnabled: input.enabled, onDemandPayoutFeePct: input.feePct },
    update: { onDemandPayoutEnabled: input.enabled, onDemandPayoutFeePct: input.feePct },
  });
}

// The on-demand fee deducted from a withdrawal request — `feePct` of the
// requested amount, or 0 when the admin has switched on-demand payouts off.
export function computeOnDemandFee(amount: number, cfg: OnDemandPayoutConfig): number {
  if (!cfg.enabled) return 0;
  return Math.round(amount * (cfg.feePct / 100) * 100) / 100;
}
