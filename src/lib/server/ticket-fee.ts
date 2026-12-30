import type { PrismaClient, Prisma } from "@/generated/prisma/client";
import { getPlatformSettings } from "@/lib/platform-settings";

type DbClient = PrismaClient | Prisma.TransactionClient;

// BoxOfficeZone's cut of paid ticket sales, by organizer plan tier. Standard
// (the "free" plan) is always 0 — Standard organizers can't sell paid
// tickets at all, so a paid ticket only ever exists under Pro/Premium. Pro
// and Premium are admin-editable (PlatformSetting.ticketFee*Pct); these are
// the fallbacks until a row is saved.
export const TICKET_FEE_DEFAULTS = { free: 0, pro: 7, premium: 5 } as const;

export type OrganizerPlanTier = "free" | "pro" | "premium";

export function normalizePlanTier(membership: string | null | undefined): OrganizerPlanTier {
  return membership === "pro" || membership === "premium" ? membership : "free";
}

// Resolves the effective ticket fee % for one festival's sales. A per-organizer
// override (User.organizerTicketFeePct, set by an admin) wins over the tier
// default; otherwise the tier maps to its configured rate. Standard is always
// 0 regardless of any override, since paid tickets shouldn't exist there.
export function resolveTicketFeePct(input: {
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

// Admin: update the plan-tier ticket fee defaults (Standard stays 0). Both
// values are percentages, clamped to a sane 0–100 range by the caller.
export async function setTicketFeeDefaults(db: DbClient, input: { proPct: number; premiumPct: number }) {
  return db.platformSetting.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", ticketFeeProPct: input.proPct, ticketFeePremiumPct: input.premiumPct },
    update: { ticketFeeProPct: input.proPct, ticketFeePremiumPct: input.premiumPct },
  });
}

// Loads everything needed and returns the effective ticket fee % for a
// festival — used by the checkout pricing path and Manage Tickets.
export async function getFestivalTicketFeePct(
  db: DbClient,
  festival: { membership: string; organizerId: string },
): Promise<number> {
  const [settings, organizer] = await Promise.all([
    getPlatformSettings(db),
    db.user.findUnique({ where: { id: festival.organizerId }, select: { organizerTicketFeePct: true } }),
  ]);
  return resolveTicketFeePct({
    tier: normalizePlanTier(festival.membership),
    organizerOverridePct: organizer?.organizerTicketFeePct != null ? Number(organizer.organizerTicketFeePct) : null,
    proPct: Number(settings.ticketFeeProPct),
    premiumPct: Number(settings.ticketFeePremiumPct),
  });
}
