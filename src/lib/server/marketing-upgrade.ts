import { getMembershipStatus } from "@/lib/server/membership-actions";
import { getMembershipPricing } from "@/lib/server/pricing";
import type { MembershipRole, PlanId } from "@/lib/membership";

const PLAN_RANK: Record<PlanId, number> = { free: 0, pro: 1, premium: 2 };

// Only these two marketing-tier keys correspond to a real membership plan —
// "standard"/"student"/any other admin-added tier key never gates on
// membership, so booking those never adds an upgrade charge.
const MEMBERSHIP_TIER_KEYS = new Set<PlanId>(["pro", "premium"]);

export type UpgradeQuote = {
  requiresUpgrade: boolean;
  fromTier: PlanId;
  toTier: PlanId | null;
  addOn: number;
};

// If the picked marketing pricing tier is "pro" or "premium" and the buyer's
// actual membership sits below that, the membership-plan price differential
// (monthly) is charged alongside the marketing booking rather than letting
// them quietly get Premium-tier pricing on a cheaper plan. This does NOT by
// itself change the buyer's membership record — see the booking's
// requiresUpgrade fields for what admins coordinate manually.
export async function computeUpgradeQuote(userId: string, role: MembershipRole, tierKey: string): Promise<UpgradeQuote> {
  const status = await getMembershipStatus(userId, role);
  const fromTier = status.planId;

  if (!MEMBERSHIP_TIER_KEYS.has(tierKey as PlanId)) {
    return { requiresUpgrade: false, fromTier, toTier: null, addOn: 0 };
  }
  const toTier = tierKey as PlanId;
  if (PLAN_RANK[toTier] <= PLAN_RANK[fromTier]) {
    return { requiresUpgrade: false, fromTier, toTier: null, addOn: 0 };
  }

  const pricing = await getMembershipPricing(role);
  const addOn = Math.max(0, Math.round((pricing[toTier].monthly - pricing[fromTier].monthly) * 100) / 100);
  return { requiresUpgrade: true, fromTier, toTier, addOn };
}
