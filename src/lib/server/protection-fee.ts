import type { PrismaClient, Prisma } from "@/generated/prisma/client";
import { getPlatformSettings } from "@/lib/platform-settings";

type DbClient = PrismaClient | Prisma.TransactionClient;

// Built-in fallback shown in the admin panel until a row is saved — mirrors
// the pattern in ticket-fee.ts / submission-fee.ts.
export const PROTECTION_FEE_DEFAULTS = { ticketProtectionPct: 5, submissionProtectionPct: 5 } as const;

export type ProtectionFeeConfig = { ticketProtectionPct: number; submissionProtectionPct: number };

// The "Protection" add-on % — a buyer/submitter-paid checkout option that
// guarantees a fuller refund later, independent of BoxOfficeZone's own
// ticket/submission fee cut. Admin-editable via the Finance → Protection
// Fees panel.
export async function getProtectionFeeConfig(db: DbClient): Promise<ProtectionFeeConfig> {
  const s = await getPlatformSettings(db);
  return {
    ticketProtectionPct: Number(s.ticketProtectionPct),
    submissionProtectionPct: Number(s.submissionProtectionPct),
  };
}

export async function setProtectionFeeConfig(db: DbClient, input: ProtectionFeeConfig) {
  return db.platformSetting.upsert({
    where: { id: "singleton" },
    create: {
      id: "singleton",
      ticketProtectionPct: input.ticketProtectionPct,
      submissionProtectionPct: input.submissionProtectionPct,
    },
    update: {
      ticketProtectionPct: input.ticketProtectionPct,
      submissionProtectionPct: input.submissionProtectionPct,
    },
  });
}

// The protection fee owed on `baseAmount` at the given percentage — shared
// rounding rule for every call site (server pricing, invoices, and the
// checkout UIs' own preview math).
export function computeProtectionFee(baseAmount: number, pct: number): number {
  return Math.round(baseAmount * (pct / 100) * 100) / 100;
}

// Built-in fallback shown in the admin panel until a row is saved. Ticket's
// 30 matches the rate NON_PROTECTED_REFUND_RATE used to hardcode in
// src/lib/ticket-cancellation.ts; submissions have no prior default, so 0
// (no refund unless the admin sets one). Timing windows and unprotected ticket
// processing fee match the same module's built-in defaults.
export const REFUND_CUTOFF_DEFAULTS = {
  ticketNonProtectedRefundPct: 30,
  submissionNonProtectedRefundPct: 0,
  ticketNonProtectedWindowHours: 24,
  ticketProtectedWindowDaysBeforeEvent: 7,
  ticketNonProtectedProcessingFeePct: 5,
} as const;

export const COMMERCIAL_POLICY_DEFAULTS = {
  ...REFUND_CUTOFF_DEFAULTS,
  accountDeletionGraceDays: 7,
} as const;

export type RefundCutoffConfig = {
  ticketNonProtectedRefundPct: number;
  submissionNonProtectedRefundPct: number;
  ticketNonProtectedWindowHours: number;
  ticketProtectedWindowDaysBeforeEvent: number;
  ticketNonProtectedProcessingFeePct: number;
};

export type CommercialPolicyConfig = RefundCutoffConfig & {
  accountDeletionGraceDays: number;
};

// The % refunded on an UNprotected cancellation/withdrawal — a protected one
// always gets 100% — plus the cancellation windows and unprotected processing
// fee deduction. Admin-editable via Finance → Protection Fees and Super Admin
// Policies.
export async function getRefundCutoffConfig(db: DbClient): Promise<RefundCutoffConfig> {
  const s = await getPlatformSettings(db);
  return {
    ticketNonProtectedRefundPct: Number(s.ticketNonProtectedRefundPct),
    submissionNonProtectedRefundPct: Number(s.submissionNonProtectedRefundPct),
    ticketNonProtectedWindowHours: Number(s.ticketNonProtectedWindowHours ?? REFUND_CUTOFF_DEFAULTS.ticketNonProtectedWindowHours),
    ticketProtectedWindowDaysBeforeEvent: Number(
      s.ticketProtectedWindowDaysBeforeEvent ?? REFUND_CUTOFF_DEFAULTS.ticketProtectedWindowDaysBeforeEvent,
    ),
    ticketNonProtectedProcessingFeePct: Number(
      s.ticketNonProtectedProcessingFeePct ?? REFUND_CUTOFF_DEFAULTS.ticketNonProtectedProcessingFeePct,
    ),
  };
}

export async function setRefundCutoffConfig(
  db: DbClient,
  input: Pick<RefundCutoffConfig, "ticketNonProtectedRefundPct" | "submissionNonProtectedRefundPct"> &
    Partial<Omit<RefundCutoffConfig, "ticketNonProtectedRefundPct" | "submissionNonProtectedRefundPct">>,
) {
  const data = {
    ticketNonProtectedRefundPct: input.ticketNonProtectedRefundPct,
    submissionNonProtectedRefundPct: input.submissionNonProtectedRefundPct,
    ...(input.ticketNonProtectedWindowHours !== undefined
      ? { ticketNonProtectedWindowHours: input.ticketNonProtectedWindowHours }
      : {}),
    ...(input.ticketProtectedWindowDaysBeforeEvent !== undefined
      ? { ticketProtectedWindowDaysBeforeEvent: input.ticketProtectedWindowDaysBeforeEvent }
      : {}),
    ...(input.ticketNonProtectedProcessingFeePct !== undefined
      ? { ticketNonProtectedProcessingFeePct: input.ticketNonProtectedProcessingFeePct }
      : {}),
  };
  return db.platformSetting.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", ...data },
    update: data,
  });
}

export async function getAccountDeletionGraceDays(db: DbClient): Promise<number> {
  const s = await getPlatformSettings(db);
  const days = Number(s.accountDeletionGraceDays ?? COMMERCIAL_POLICY_DEFAULTS.accountDeletionGraceDays);
  return Number.isInteger(days) && days >= 1 ? days : COMMERCIAL_POLICY_DEFAULTS.accountDeletionGraceDays;
}

export async function getCommercialPolicyConfig(db: DbClient): Promise<CommercialPolicyConfig> {
  const s = await getPlatformSettings(db);
  return {
    ticketNonProtectedRefundPct: Number(s.ticketNonProtectedRefundPct),
    submissionNonProtectedRefundPct: Number(s.submissionNonProtectedRefundPct),
    ticketNonProtectedWindowHours: Number(s.ticketNonProtectedWindowHours ?? COMMERCIAL_POLICY_DEFAULTS.ticketNonProtectedWindowHours),
    ticketProtectedWindowDaysBeforeEvent: Number(
      s.ticketProtectedWindowDaysBeforeEvent ?? COMMERCIAL_POLICY_DEFAULTS.ticketProtectedWindowDaysBeforeEvent,
    ),
    ticketNonProtectedProcessingFeePct: Number(
      s.ticketNonProtectedProcessingFeePct ?? COMMERCIAL_POLICY_DEFAULTS.ticketNonProtectedProcessingFeePct,
    ),
    accountDeletionGraceDays: Number(s.accountDeletionGraceDays ?? COMMERCIAL_POLICY_DEFAULTS.accountDeletionGraceDays),
  };
}

export async function setCommercialPolicyConfig(db: DbClient, input: Partial<CommercialPolicyConfig>) {
  return db.platformSetting.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", ...input },
    update: { ...input },
  });
}

// Which creator plans include Submission Protection for free (no add-on fee,
// submission is treated as protected). Admin-editable via the Finance →
// Protection Fees panel's "Plan perks" card; defaults to Premium only.
export const PROTECTION_PERK_DEFAULTS = { submissionProtectionFreeForPro: false, submissionProtectionFreeForPremium: true } as const;

export type ProtectionPerkConfig = { submissionProtectionFreeForPro: boolean; submissionProtectionFreeForPremium: boolean };

export async function getProtectionPerkConfig(db: DbClient): Promise<ProtectionPerkConfig> {
  const s = await getPlatformSettings(db);
  return {
    submissionProtectionFreeForPro: s.submissionProtectionFreeForPro,
    submissionProtectionFreeForPremium: s.submissionProtectionFreeForPremium,
  };
}

export async function setProtectionPerkConfig(db: DbClient, input: ProtectionPerkConfig) {
  return db.platformSetting.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", ...input },
    update: { ...input },
  });
}
