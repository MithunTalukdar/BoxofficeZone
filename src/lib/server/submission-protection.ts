import type { PrismaClient, Prisma } from "@/generated/prisma/client";
import { getProtectionFeeConfig, getProtectionPerkConfig } from "@/lib/server/protection-fee";

type DbClient = PrismaClient | Prisma.TransactionClient;

export type SubmissionProtectionPlan = {
  // Every paid line in this order is covered (bought, or included free by plan).
  covered: boolean;
  // Percent of each paid line's fee charged on top for the add-on. 0 when the
  // creator didn't ask for it or when their plan includes it for free.
  chargePct: number;
  // The creator's plan (current, or one bundled into this very order) includes
  // Submission Protection at no charge. Which plans qualify is an admin setting
  // (Finance → Protection Fees → Plan perks).
  freeByPlan: boolean;
};

// Single server-side decision for Submission Protection, shared by the
// create-order routes (what to charge) and POST /api/v1/submissions (what to
// persist), so the two can never disagree. The client's `requested` flag only
// ever asks to buy the add-on; the fee rate and which plans get it free are
// always admin-configured, and the plan itself is always read from the DB.
export async function resolveSubmissionProtection(
  db: DbClient,
  creatorId: string,
  opts: { requested: boolean; upgradeTier?: "Pro" | "Premium" | null },
): Promise<SubmissionProtectionPlan> {
  const [user, perks] = await Promise.all([
    db.user.findUnique({ where: { id: creatorId }, select: { creatorMembership: true } }),
    getProtectionPerkConfig(db),
  ]);
  const plans = new Set<string>([user?.creatorMembership ?? "free"]);
  if (opts.upgradeTier) plans.add(opts.upgradeTier.toLowerCase());
  const freeByPlan =
    (plans.has("premium") && perks.submissionProtectionFreeForPremium) ||
    (plans.has("pro") && perks.submissionProtectionFreeForPro);

  if (freeByPlan) return { covered: true, chargePct: 0, freeByPlan: true };
  if (!opts.requested) return { covered: false, chargePct: 0, freeByPlan: false };
  const cfg = await getProtectionFeeConfig(db);
  return { covered: true, chargePct: cfg.submissionProtectionPct, freeByPlan: false };
}
