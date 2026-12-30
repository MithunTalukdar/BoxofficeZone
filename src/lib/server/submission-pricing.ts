import { projectEligibilityError, submissionRound } from "@/lib/server/submission-eligibility";
import { festivalDirectLinkOr } from "@/lib/server/public-festivals";
import type { PrismaClient, Prisma } from "@/generated/prisma/client";
import { checkStudentIdImage, effectiveStudentFee, studentEligibilityError } from "@/lib/student-fee";
import { isDiscountCodeUsable } from "@/lib/discount-code";
import { getExchangeRate } from "@/lib/server/geo-currency";
import { isSupportedCurrency, parseCurrencyCode } from "@/lib/currency";

type DbClient = PrismaClient | Prisma.TransactionClient;

export class SubmissionPricingError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export type SubmissionCartItemInput = {
  projectId: string;
  festivalId: string;
  categoryId: string;
  // Which round the submitter picked. Optional for backward compatibility —
  // omitted, the category's flat fee is used (its pre-per-deadline-pricing
  // behavior); when a CategoryDeadlinePrice override exists for this
  // (categoryId, deadlineId) pair, it takes priority over the category's own
  // standard/premium/pro/studentFee for that field.
  deadlineId?: string;
  categoryPassword?: string;
  studentIdImage?: string;
  tier: "Standard" | "Pro" | "Premium";
  // Submitting at the Student rate (needs an institute ID — enforced when the submission is created).
  asStudent?: boolean;
  discountCode?: string;
  applyInvitationDiscount?: boolean;
};

// Resolves the fee for a tier at a specific deadline: an explicit
// CategoryDeadlinePrice override for that field wins, otherwise falls back to
// the category's own flat fee.
function resolveTierFee(
  tier: "Standard" | "Pro" | "Premium",
  category: { standardFee: string | null; premiumFee: string | null; proFee: string | null },
  override: { standardFee: string | null; premiumFee: string | null; proFee: string | null } | null,
) {
  const field = tier === "Premium" ? "premiumFee" : tier === "Pro" ? "proFee" : "standardFee";
  const overrideFee = override?.[field];
  return overrideFee || category[field];
}

// Mirrors the fee-estimate logic in POST /api/v1/submissions (tier-based base
// fee, discount code, invitation discount) — kept in one place so the
// create-order routes and the actual submission-creation route can never
// drift on what a cart line is expected to cost. Read-only: never consumes
// the discount code or invitation (that atomic consume still only happens
// inside the submission's own transaction) — this is purely for pricing the
// gateway order up front.
export async function estimateSubmissionItemFee(db: DbClient, item: SubmissionCartItemInput, creatorId: string) {
  const project = await db.project.findFirst({
    where: { id: item.projectId, creatorId, suspended: false },
    select: { country: true, city: true, completionYear: true, runtime: true },
  });
  if (!project) throw new SubmissionPricingError(404, "NOT_FOUND", "Project not found.");
  const category = await db.festivalCategory.findFirst({
    where: { id: item.categoryId, festival: { OR: festivalDirectLinkOr() } },
    include: {
      festival: { select: { id: true, currency: true, submissionCloseDate: true, acceptSubmissions: true, openDate: true, approvalStatus: true, suspended: true } },
      deadlinePrices: item.deadlineId ? { where: { deadlineId: item.deadlineId } } : false,
    },
  });
  if (!category || category.festivalId !== item.festivalId) {
    throw new SubmissionPricingError(400, "VALIDATION_ERROR", "Category does not belong to this festival.");
  }
  if (!category.festival.acceptSubmissions || (category.festival.openDate && category.festival.openDate > new Date()) || category.festival.approvalStatus !== "approved" || category.festival.suspended) {
    throw new SubmissionPricingError(400, "VALIDATION_ERROR", "This festival is not accepting submissions.");
  }

  if (category.password && category.password !== item.categoryPassword) {
    throw new SubmissionPricingError(403, "INVALID_CATEGORY_PASSWORD", "That category password is incorrect.");
  }
  const problem = projectEligibilityError(category, project);
  if (problem) throw new SubmissionPricingError(400, problem.code, problem.message);
  const existing = await db.submission.findFirst({
    where: { projectId: item.projectId, categoryId: category.id, festivalId: category.festivalId },
    select: { id: true },
  });
  if (existing) throw new SubmissionPricingError(409, "CONFLICT", "This project has already been submitted to this category.");
  const override = category.deadlinePrices && category.deadlinePrices.length > 0 ? category.deadlinePrices[0] : null;
  const studentProblem = studentEligibilityError(category, override, !!item.asStudent);
  if (studentProblem) throw new SubmissionPricingError(400, "STUDENT_RULE", studentProblem);
  const idProblem = item.asStudent && checkStudentIdImage(item.studentIdImage);
  if (idProblem) throw new SubmissionPricingError(400, "STUDENT_ID_REQUIRED", idProblem);
  const tierFee = item.asStudent ? effectiveStudentFee(category, override) : resolveTierFee(item.tier, category, override);
  const baseFee = Number(tierFee) || 0;

  let waiver = null;
  let discountAmount = 0;
  if (item.discountCode) {
    const code = await db.discountCode.findUnique({
      where: { festivalId_code: { festivalId: item.festivalId, code: item.discountCode.toUpperCase() } },
    });
    if (code && isDiscountCodeUsable(code, "submissions")) {
      waiver = code;
      discountAmount = code.type === "percentage" ? (baseFee * Number(code.value)) / 100 : Math.min(Number(code.value), baseFee);
    }
  }

  const round = await submissionRound(db, category, category.festival.submissionCloseDate, item.deadlineId, waiver);
  if (round.error) throw new SubmissionPricingError(400, round.error.code, round.error.message);
  let invitationDiscountEstimate = 0;
  if (item.applyInvitationDiscount) {
    const invite = await db.festivalInvite.findUnique({
      where: { festivalId_projectId: { festivalId: item.festivalId, projectId: item.projectId } },
    });
    if (invite && invite.status === "active") {
      invitationDiscountEstimate = (baseFee * Number(invite.discountPercent)) / 100;
    }
  }

  const fee = Math.round(Math.max(0, baseFee - discountAmount - invitationDiscountEstimate) * 100) / 100;
  return { fee, currency: parseCurrencyCode(category.festival.currency) };
}

// Prices a whole cart (one gateway order can bundle several categories,
// possibly across festivals with different native currencies — a pre-existing
// checkout edge case) into a single charge currency. Each line is priced in
// its own festival's currency and only converted, via a freshly-fetched live
// rate (never a client-supplied one), when summing into a different requested
// checkout currency. Falls back to summing unconverted (rate 1) for any line
// whose conversion can't be resolved, same fail-open-to-safe behavior as
// computeCheckoutTotals in ticket-pricing.ts — the total this returns is what
// the gateway order actually gets opened for, so undercounting here only
// ever means overcharging safety margin never applies; the real amount owed
// is still independently recomputed per submission in POST /api/v1/submissions.
export async function estimateSubmissionCartTotal(
  db: DbClient,
  creatorId: string,
  items: SubmissionCartItemInput[],
  checkoutCurrency: string | undefined,
  membershipUpgradeUsd: number,
  // Percent added on top of each paid line for Submission Protection (0 = none).
  protectionPct = 0,
) {
  const requested = checkoutCurrency?.toUpperCase();
  const chargeCurrency = requested && isSupportedCurrency(requested) ? requested : "USD";

  const rateCache = new Map<string, number>();
  const rateTo = async (from: string) => {
    if (from === chargeCurrency) return 1;
    const key = from;
    if (rateCache.has(key)) return rateCache.get(key)!;
    const rate = await getExchangeRate(from, chargeCurrency);
    if (!rate || rate <= 0 || !Number.isFinite(rate)) {
      throw new SubmissionPricingError(503, "RATE_UNAVAILABLE", "Currency conversion is unavailable. Please try again later.");
    }
    rateCache.set(key, rate);
    return rate;
  };

  const priced: { item: SubmissionCartItemInput; fee: number; currency: string; protectionFee: number }[] = [];
  let total = 0;
  const seen = new Set<string>();
  for (const item of items) {
    const key = JSON.stringify([item.projectId, item.festivalId, item.categoryId]);
    if (seen.has(key)) throw new SubmissionPricingError(409, "CONFLICT", "Remove duplicate categories before checkout.");
    seen.add(key);
    const { fee, currency } = await estimateSubmissionItemFee(db, item, creatorId);
    const protectionFee = fee > 0 && protectionPct > 0 ? Math.round(fee * protectionPct) / 100 : 0;
    priced.push({ item, fee, currency, protectionFee });
    if (fee <= 0) continue;
    const rate = await rateTo(currency);
    total += (fee + protectionFee) * rate;
  }

  if (membershipUpgradeUsd > 0) {
    const rate = await rateTo("USD");
    total += membershipUpgradeUsd * rate;
  }

  return { currency: chargeCurrency, total: Math.round(total * 100) / 100, priced };
}
