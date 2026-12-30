import { prisma } from "@/lib/auth";
import { PLAN_PRICING, type MembershipRole, type PlanId, type PlanPricingTable } from "@/lib/membership";
import { STREAMING_PLANS, type StreamingPlanDef, type StreamingPlanId } from "@/app/organizer-dashboard/components/orgStreamingPlanShared";

const EDITABLE_PLAN_IDS: Exclude<PlanId, "free">[] = ["pro", "premium"];
const STREAMING_PLAN_IDS: StreamingPlanId[] = ["basic", "standard", "premium"];

// Membership prices differ by role (creator vs organizer) — admin overrides
// are stored per role+planId, falling back to the hardcoded PLAN_PRICING
// defaults for whichever rows haven't been customized yet.
export async function getMembershipPricing(role: MembershipRole): Promise<PlanPricingTable> {
  const rows = await prisma.membershipPricing.findMany({ where: { role } });
  const table: PlanPricingTable = {
    free: { monthly: 0, annual: 0 },
    pro: { ...PLAN_PRICING.pro },
    premium: { ...PLAN_PRICING.premium },
  };
  for (const row of rows) {
    if (row.planId === "pro" || row.planId === "premium") {
      table[row.planId] = { monthly: Number(row.monthly), annual: Number(row.annual) };
    }
  }
  return table;
}

// Organizer-only screening/streaming plan prices — the plan name and feature
// copy stay fixed (see STREAMING_PLANS); price and storage allotment are
// both admin-editable, falling back to the hardcoded defaults until overridden.
export async function getStreamingPlanPricing(): Promise<Record<StreamingPlanId, StreamingPlanDef>> {
  const rows = await prisma.streamingPlanPricing.findMany();
  const table: Record<StreamingPlanId, StreamingPlanDef> = { ...STREAMING_PLANS };
  for (const row of rows) {
    const planId = row.planId as StreamingPlanId;
    if (STREAMING_PLAN_IDS.includes(planId)) {
      table[planId] = {
        ...table[planId],
        price: Number(row.price),
        storageGB: row.storageGB ?? table[planId].storageGB,
      };
    }
  }
  return table;
}

export async function getMembershipPricingWithMeta(role: MembershipRole) {
  const rows = await prisma.membershipPricing.findMany({ where: { role } });
  const prices: PlanPricingTable = {
    free: { monthly: 0, annual: 0 },
    pro: { ...PLAN_PRICING.pro },
    premium: { ...PLAN_PRICING.premium },
  };
  const customized: Record<Exclude<PlanId, "free">, boolean> = { pro: false, premium: false };
  for (const row of rows) {
    if (row.planId === "pro" || row.planId === "premium") {
      prices[row.planId] = { monthly: Number(row.monthly), annual: Number(row.annual) };
      customized[row.planId] = true;
    }
  }
  return { prices, customized };
}

export async function getStreamingPlanPricingWithMeta() {
  const rows = await prisma.streamingPlanPricing.findMany();
  const plans: Record<StreamingPlanId, StreamingPlanDef> = { ...STREAMING_PLANS };
  const customized: Record<StreamingPlanId, boolean> = { basic: false, standard: false, premium: false };
  for (const row of rows) {
    const planId = row.planId as StreamingPlanId;
    if (STREAMING_PLAN_IDS.includes(planId)) {
      plans[planId] = {
        ...plans[planId],
        price: Number(row.price),
        storageGB: row.storageGB ?? plans[planId].storageGB,
      };
      customized[planId] = true;
    }
  }
  return { plans, customized };
}

export async function setMembershipPrice(role: MembershipRole, planId: Exclude<PlanId, "free">, monthly: number, annual: number) {
  return prisma.membershipPricing.upsert({
    where: { role_planId: { role, planId } },
    create: { role, planId, monthly, annual },
    update: { monthly, annual },
  });
}

export async function resetMembershipPrice(role: MembershipRole, planId: Exclude<PlanId, "free">) {
  return prisma.membershipPricing.deleteMany({ where: { role, planId } });
}

export async function setStreamingPlanPricing(planId: StreamingPlanId, price: number, storageGB: number) {
  return prisma.streamingPlanPricing.upsert({
    where: { planId },
    create: { planId, price, storageGB },
    update: { price, storageGB },
  });
}

export async function resetStreamingPlanPricing(planId: StreamingPlanId) {
  return prisma.streamingPlanPricing.deleteMany({ where: { planId } });
}

export { EDITABLE_PLAN_IDS, STREAMING_PLAN_IDS };
