import type { PrismaClient, Prisma } from "@/generated/prisma/client";
import { getPlatformSettings } from "@/lib/platform-settings";
import { normalizePlanTier, type OrganizerPlanTier } from "@/lib/server/ticket-fee";

type DbClient = PrismaClient | Prisma.TransactionClient;

// BoxOfficeZone's cut of paid submission fees, by organizer plan tier.
// Standard ("free") is always 0 — Standard hosts can't charge submission
// fees. Pro/Premium are admin-editable (PlatformSetting.submissionFee*Pct);
// these are the fallbacks until a row is saved.
export const SUBMISSION_FEE_DEFAULTS = { free: 0, pro: 12, premium: 9 } as const;

// Resolves the effective submission fee % for one festival. A per-organizer
// override (User.organizerSubmissionFeePct) wins over the tier default.
// Standard is always 0.
export function resolveSubmissionFeePct(input: {
  tier: OrganizerPlanTier;
  organizerOverridePct: number | null;
  proPct: number;
  premiumPct: number;
}): number {
  if (input.tier === "free") return 0;
  if (input.organizerOverridePct != null && Number.isFinite(input.organizerOverridePct)) {
    return Math.max(0, input.organizerOverridePct);
  }
  return input.tier === "premium" ? input.premiumPct : input.proPct;
}

export async function getFestivalSubmissionFeePct(
  db: DbClient,
  festival: { membership: string; organizerId: string },
): Promise<number> {
  const [settings, organizer] = await Promise.all([
    getPlatformSettings(db),
    db.user.findUnique({ where: { id: festival.organizerId }, select: { organizerSubmissionFeePct: true } }),
  ]);
  return resolveSubmissionFeePct({
    tier: normalizePlanTier(festival.membership),
    organizerOverridePct: organizer?.organizerSubmissionFeePct != null ? Number(organizer.organizerSubmissionFeePct) : null,
    proPct: Number(settings.submissionFeeProPct),
    premiumPct: Number(settings.submissionFeePremiumPct),
  });
}

// Admin: update the plan-tier submission fee defaults (Standard stays 0).
export async function setSubmissionFeeDefaults(db: DbClient, input: { proPct: number; premiumPct: number }) {
  return db.platformSetting.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", submissionFeeProPct: input.proPct, submissionFeePremiumPct: input.premiumPct },
    update: { submissionFeeProPct: input.proPct, submissionFeePremiumPct: input.premiumPct },
  });
}
