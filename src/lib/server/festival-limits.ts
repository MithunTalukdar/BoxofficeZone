import type { PrismaClient, Prisma } from "@/generated/prisma/client";
import { getPlatformSettings } from "@/lib/platform-settings";

type Client = PrismaClient | Prisma.TransactionClient;

export type OrganizerPlan = "standard" | "pro" | "premium";

/**
 * Visibilities that make a festival live to an audience, and therefore spend
 * one of the plan's per-year festival slots. "draft" and "private" are free —
 * an organizer can prepare (or abandon) as many of those as they like without
 * touching the quota.
 */
export const PUBLISHED_VISIBILITIES = ["public", "unlisted", "creator"] as const;

export function isPublishedVisibility(visibility: string | null | undefined): boolean {
  return (PUBLISHED_VISIBILITIES as readonly string[]).includes(visibility ?? "");
}

/** Normalise the `organizerMembership` session/user value to a plan key. */
export function organizerPlanOf(membership: string | null | undefined): OrganizerPlan {
  if (membership === "pro") return "pro";
  if (membership === "premium") return "premium";
  return "standard";
}

/**
 * The per-year festival-publish cap for a plan. 0 (the stored "unlimited"
 * sentinel) is returned as `null` — callers treat `null` as no limit.
 */
export function resolveFestivalYearLimit(
  settings: { festivalsPerYearStandard: number; festivalsPerYearPro: number; festivalsPerYearPremium: number },
  plan: OrganizerPlan,
): number | null {
  const raw =
    plan === "pro" ? settings.festivalsPerYearPro
      : plan === "premium" ? settings.festivalsPerYearPremium
        : settings.festivalsPerYearStandard;
  return raw > 0 ? raw : null;
}

export type QuotaWindow = { start: Date; end: Date; kind: "plan" | "year" };

/**
 * The period the per-year cap is counted over: the organizer's current paid
 * plan (start date to end date, from their active membership subscription —
 * including admin-granted ones), or the calendar year when they have no active
 * paid plan.
 */
export async function getQuotaWindow(client: Client, organizerId: string, now = new Date()): Promise<QuotaWindow> {
  const sub = await client.membershipSubscription.findFirst({
    where: { userId: organizerId, role: "organizer", status: "active", expiresAt: { gt: now } },
    orderBy: { purchasedAt: "desc" },
    select: { purchasedAt: true, expiresAt: true },
  });
  if (sub) return { start: sub.purchasedAt, end: sub.expiresAt, kind: "plan" };
  const y = now.getUTCFullYear();
  return { start: new Date(Date.UTC(y, 0, 1)), end: new Date(Date.UTC(y, 11, 31, 23, 59, 59, 999)), kind: "year" };
}

/**
 * How many festival editions this organizer has *published* inside the window:
 * every archived edition whose publishedAt falls in it, plus the current live
 * edition if it was published in it.
 *
 * An archive-and-reset reuses the same Festival row, so the edition's
 * publishedAt is copied onto the FestivalArchive row and cleared on the
 * Festival — each edition is therefore counted exactly once, when it actually
 * went live. Archiving on its own spends nothing; it just frees the organizer
 * to build the next edition, which spends a slot when *it* is published.
 * Unpublished drafts never count, and dropping a published festival back to
 * draft does not refund its slot.
 */
export async function countFestivalPublishesInWindow(client: Client, organizerId: string, window: QuotaWindow): Promise<number> {
  const range = { gte: window.start, lte: window.end };
  const [archivesInWindow, festival] = await Promise.all([
    client.festivalArchive.count({ where: { organizerId, publishedAt: range } }),
    client.festival.findFirst({ where: { organizerId }, orderBy: { createdAt: "asc" }, select: { publishedAt: true } }),
  ]);
  const p = festival?.publishedAt;
  const currentCounts = p && p >= window.start && p <= window.end ? 1 : 0;
  return archivesInWindow + currentCounts;
}

export type FestivalCreationQuota = {
  plan: OrganizerPlan;
  limit: number | null; // null = unlimited
  used: number;
  remaining: number | null;
  unlimited: boolean;
  /** Whether another edition may be published in the current window. */
  canStart: boolean;
  /** The period the cap is counted over (ISO dates): the plan's start and end. */
  windowStart: string;
  windowEnd: string;
  windowKind: "plan" | "year";
};

export async function getFestivalCreationQuota(
  client: Client,
  organizerId: string,
  membership: string | null | undefined,
): Promise<FestivalCreationQuota> {
  const plan = organizerPlanOf(membership);
  const settings = await getPlatformSettings(client);
  const limit = resolveFestivalYearLimit(settings, plan);
  const window = await getQuotaWindow(client, organizerId);
  const used = await countFestivalPublishesInWindow(client, organizerId, window);
  const windowFields = { windowStart: window.start.toISOString(), windowEnd: window.end.toISOString(), windowKind: window.kind };

  if (limit === null) {
    return { plan, limit: null, used, remaining: null, unlimited: true, canStart: true, ...windowFields };
  }
  return {
    plan,
    limit,
    used,
    remaining: Math.max(0, limit - used),
    unlimited: false,
    canStart: used < limit,
    ...windowFields,
  };
}

const PLAN_LABEL: Record<OrganizerPlan, string> = { standard: "Standard", pro: "Pro", premium: "Premium" };

function fmtWindowDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export function festivalLimitMessage(quota: FestivalCreationQuota): string {
  const noun = quota.limit === 1 ? "festival / Workshop" : "festivals / Workshops";
  return `Your ${PLAN_LABEL[quota.plan]} plan allows ${quota.limit} ${noun} to be published between ${fmtWindowDate(quota.windowStart)} and ${fmtWindowDate(quota.windowEnd)}, and you've published ${quota.used}. Save it as a draft for now, then upgrade your plan or wait until your next plan period to publish it.`;
}
