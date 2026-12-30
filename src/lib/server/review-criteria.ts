import { prisma } from "@/lib/auth";

// Admin-managed rating categories shown alongside the fixed "Overall Rating"
// star on every review form/display. Reviews store their per-criterion
// scores in Review.categoryRatings (a {key: 1-5} JSON map) keyed by
// ReviewCriterion.key as it existed at submission time, so renaming a label
// later doesn't touch historical data, and deleting a criterion just makes
// that key stop rendering.
export type ReviewCriterionDTO = {
  id: string;
  key: string;
  label: string;
  sortOrder: number;
  active: boolean;
};

export async function getActiveReviewCriteria(): Promise<ReviewCriterionDTO[]> {
  return prisma.reviewCriterion.findMany({
    where: { active: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, key: true, label: true, sortOrder: true, active: true },
  });
}

export async function getAllReviewCriteria(): Promise<ReviewCriterionDTO[]> {
  return prisma.reviewCriterion.findMany({
    orderBy: { sortOrder: "asc" },
    select: { id: true, key: true, label: true, sortOrder: true, active: true },
  });
}

// Keeps only ratings for currently-active criteria, clamped to 1-5 ints —
// so a stale client can't smuggle in an old/removed key or an out-of-range
// score. Missing keys are simply omitted (not every criterion is mandatory).
export function sanitizeCategoryRatings(
  input: unknown,
  activeCriteria: Pick<ReviewCriterionDTO, "key">[],
): Record<string, number> {
  const activeKeys = new Set(activeCriteria.map((c) => c.key));
  const out: Record<string, number> = {};
  if (input && typeof input === "object") {
    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      if (!activeKeys.has(key)) continue;
      const n = Number(value);
      if (Number.isInteger(n) && n >= 1 && n <= 5) out[key] = n;
    }
  }
  return out;
}

export function slugifyKey(label: string): string {
  const base = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || `criterion-${Date.now()}`;
}
