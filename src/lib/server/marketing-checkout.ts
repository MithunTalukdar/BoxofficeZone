import { prisma } from "@/lib/auth";
import { computeUpgradeQuote } from "@/lib/server/marketing-upgrade";
import { getPlatformSettings } from "@/lib/platform-settings";
import { isSupportedCurrency } from "@/lib/currency";
import { getExchangeRate } from "@/lib/server/geo-currency";
import type { MembershipRole } from "@/lib/membership";

export class MarketingCheckoutError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function walletDebtField(role: MembershipRole) {
  return role === "creator" ? "creatorWalletDebt" : "organizerWalletDebt";
}

// The wallet balance available to spend on a marketing booking — an
// existing credit only (a negative walletDebt), never a reason to open up
// new debt. Never negative.
export async function getWalletCredit(userId: string, role: MembershipRole): Promise<number> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { [walletDebtField(role)]: true } });
  const debt = Number((user as Record<string, unknown>)[walletDebtField(role)]);
  return Math.max(0, -debt);
}

export type MarketingTotal = {
  service: { id: string; title: string; category: string; targetRole: string; units: string[]; slotsPerUnit: number };
  tier: { key: string; label: string };
  basePrice: number;
  upgrade: Awaited<ReturnType<typeof computeUpgradeQuote>>;
  total: number;
  // The catalog is priced by the admin in one reference currency
  // (PlatformSetting.marketingCatalogCurrency); `currency` below is what the
  // buyer actually sees/pays, converted from that reference into their own
  // region's currency — same "detect visitor region, convert, charge in
  // that" pattern as ticket/submission/donation checkout (see
  // src/lib/server/geo-currency.ts). `rate` of 1 means no conversion
  // happened (visitor already in the reference currency, or detection/rate
  // lookup failed — safe fallback, never blocks checkout).
  currency: string;
  rate: number;
};

// Recomputes exactly what a marketing booking checkout is worth — mirrors
// the price/upgrade-quote math the checkout UI shows, so a gateway order
// created from this total lines up with what the buyer was shown, and so
// the finalize step (POST /api/v1/marketing/bookings) never trusts a
// client-submitted price. `total` is what actually gets charged, split
// between an existing wallet credit and whatever gateway makes up the rest.
//
// `requestedCurrency` is the buyer's detected region currency (from
// /api/v1/currency/context) — never trusted blindly: only used if it's a
// currency this app supports, and the exchange rate is re-fetched
// server-side rather than trusting any client-supplied rate.
export async function computeMarketingTotal(
  userId: string,
  role: MembershipRole,
  input: { serviceId: string; tierKey: string; unit: string },
  requestedCurrency?: string,
): Promise<MarketingTotal> {
  const service = await prisma.marketingService.findUnique({ where: { id: input.serviceId } });
  if (!service || !service.isActive) {
    throw new MarketingCheckoutError(404, "NOT_FOUND", "Service not found.");
  }
  if (!service.units.includes(input.unit)) {
    throw new MarketingCheckoutError(400, "BAD_REQUEST", "This service doesn't offer that unit.");
  }
  if (service.targetRole !== "both" && service.targetRole !== role) {
    throw new MarketingCheckoutError(403, "FORBIDDEN", "This service isn't available for your dashboard.");
  }
  const tier = (service.tiers as { key: string; label: string; prices: Record<string, number> }[]).find((t) => t.key === input.tierKey);
  const basePrice = tier?.prices?.[input.unit];
  if (!tier || basePrice == null) {
    throw new MarketingCheckoutError(400, "BAD_REQUEST", "Invalid tier for this service/unit.");
  }

  // computeUpgradeQuote's addOn is a membership-plan price differential —
  // always USD (see getMembershipPricing) — independent of what currency the
  // marketing catalog itself is priced in, so it needs its own USD-based
  // conversion rate rather than the catalog's base-currency rate (same
  // "festival amount at `rate`, USD platform fee at `usdRate`" split
  // SubmissionCheckoutClient uses for its own bundled membership upgrade fee).
  const upgrade = await computeUpgradeQuote(userId, role, tier.key);

  const { marketingCatalogCurrency: baseCurrency } = await getPlatformSettings(prisma);
  const requested = requestedCurrency?.toUpperCase();
  const currency = requested && isSupportedCurrency(requested) ? requested : baseCurrency;
  const rate = currency === baseCurrency ? 1 : await getExchangeRate(baseCurrency, currency);
  const usdRate = currency === "USD" ? 1 : await getExchangeRate("USD", currency);
  if (!rate || !Number.isFinite(rate) || rate <= 0 || !usdRate || !Number.isFinite(usdRate) || usdRate <= 0) {
    throw new MarketingCheckoutError(503, "RATE_UNAVAILABLE", "Could not confirm the exchange rate. Please retry.");
  }

  const convertedAddOn = Math.round(upgrade.addOn * usdRate * 100) / 100;
  const convertedBasePrice = Math.round(basePrice * rate * 100) / 100;

  return {
    service: { id: service.id, title: service.title, category: service.category, targetRole: service.targetRole, units: service.units, slotsPerUnit: service.slotsPerUnit },
    tier: { key: tier.key, label: tier.label },
    basePrice: convertedBasePrice,
    upgrade: { ...upgrade, addOn: convertedAddOn },
    total: Math.round((convertedBasePrice + (upgrade.requiresUpgrade ? convertedAddOn : 0)) * 100) / 100,
    currency,
    rate,
  };
}

// What a gateway order should be created for: the portion of the total an
// existing wallet credit doesn't already cover. Never negative — a `remaining`
// of 0 means the wallet credit alone covers the whole booking and no gateway
// charge is needed at all.
//
// The wallet ledger (creatorWalletDebt/organizerWalletDebt) is always
// USD-denominated — same as the marketing/design catalog's own wallet use
// elsewhere in this file and AwardPrizeModal's prize wallet. Applying it
// against a `total` priced in a different currency would silently treat,
// say, $50 of credit as ₹50, so credit is only ever offered/applied when
// the checkout is actually charging in USD.
export async function previewMarketingGatewayAmount(userId: string, role: MembershipRole, total: number, currency: string): Promise<{ credit: number; remaining: number }> {
  const credit = currency === "USD" ? await getWalletCredit(userId, role) : 0;
  const remaining = Math.round(Math.max(0, total - credit) * 100) / 100;
  return { credit, remaining };
}
