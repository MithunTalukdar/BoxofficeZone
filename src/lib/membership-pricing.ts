import { PLAN_PRICING } from "@/lib/membership";

export type MembershipTier = "Standard" | "Pro" | "Premium";

/** One-time bundled upgrade fee shown at checkout when a creator picks a
 * higher-tier price than their account currently has. Derived from the
 * single source of truth (`PLAN_PRICING` monthly rates) so checkout and
 * the Upgrade panel never drift apart. */
export const MEMBERSHIP_UPGRADE_PRICE: Record<"Pro" | "Premium", number> = {
  Pro: PLAN_PRICING.pro.monthly,
  Premium: PLAN_PRICING.premium.monthly,
};

export function tierRank(tier: MembershipTier | undefined): number {
  if (tier === "Premium") return 2;
  if (tier === "Pro") return 1;
  return 0;
}

export function higherTier(a: MembershipTier, b: MembershipTier): MembershipTier {
  return tierRank(a) >= tierRank(b) ? a : b;
}
