import { prisma } from "@/lib/auth";
import {
  PLAN_FEATURE_DEFAULTS,
  PLAN_CARD_DEFAULTS,
  type PlanCardFeatures,
  type PlanCardPlanId,
  type PlanFeatureComparisonRow,
  type PlanFeatureRoleId,
} from "@/lib/planFeatureDefaults";

// Admin overrides for the "Full Feature Comparison" table — if no rows exist
// for a role, the hardcoded defaults are returned untouched. Once an admin
// saves any row for a role, that role's entire table comes from the database
// (see setPlanFeatureRows — it replaces the full set per role).
export async function getPlanFeatureRows(role: PlanFeatureRoleId): Promise<PlanFeatureComparisonRow[]> {
  const rows = await prisma.planFeatureRow.findMany({ where: { role }, orderBy: { order: "asc" } });
  if (rows.length === 0) return PLAN_FEATURE_DEFAULTS[role];
  return rows.map((row) => ({ feature: row.feature, standard: row.standard, pro: row.pro, premium: row.premium }));
}

export async function setPlanFeatureRows(role: PlanFeatureRoleId, rows: PlanFeatureComparisonRow[]) {
  await prisma.$transaction([
    prisma.planFeatureRow.deleteMany({ where: { role } }),
    prisma.planFeatureRow.createMany({
      data: rows.map((row, order) => ({ role, order, ...row })),
    }),
  ]);
}

const CARD_PLANS: PlanCardPlanId[] = ["free", "pro", "premium"];

// Admin overrides for the bullet lists on the plan cards — per plan, falling back to the hardcoded
// defaults for any plan the admin hasn't customized.
export async function getPlanCardFeatures(role: PlanFeatureRoleId): Promise<PlanCardFeatures> {
  const rows = await prisma.planCardFeatureList.findMany({ where: { role } });
  const out: PlanCardFeatures = { ...PLAN_CARD_DEFAULTS[role] };
  for (const row of rows) {
    if (CARD_PLANS.includes(row.plan as PlanCardPlanId)) out[row.plan as PlanCardPlanId] = row.features;
  }
  return out;
}

export async function setPlanCardFeatures(role: PlanFeatureRoleId, cards: PlanCardFeatures) {
  await prisma.$transaction(
    CARD_PLANS.map((plan) =>
      prisma.planCardFeatureList.upsert({
        where: { role_plan: { role, plan } },
        create: { role, plan, features: cards[plan] },
        update: { features: cards[plan] },
      }),
    ),
  );
}
