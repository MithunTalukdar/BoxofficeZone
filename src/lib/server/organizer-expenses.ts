import { prisma } from "@/lib/auth";
import { planLabel, type PlanId } from "@/lib/membership";
import { parseCurrencyCode } from "@/lib/currency";
import { getExchangeRate } from "@/lib/server/geo-currency";
import { isLegacyStreamingPlanWalletRow } from "@/lib/server/legacy-wallet-rows";

export type ExpenseStatus = "Paid" | "Processing" | "Failed" | "Refunded";

export class OrganizerExpenseRateUnavailableError extends Error {
  readonly code = "RATE_UNAVAILABLE";
  constructor(currencies: string[]) {
    super(`Exchange rate unavailable for ${currencies.join(", ")}.`);
    this.name = "OrganizerExpenseRateUnavailableError";
  }
}

export type OrganizerExpense = {
  id: string;              // Payment ID
  date: string;            // Payment Date (yyyy-mm-dd)
  type: string;            // Payment Type
  details: string;         // Payment Details
  amount: number;          // Net Payment Amount (USD, net of any refund)
  grossAmount: number;     // charged before refund (USD)
  refundAmount: number;    // refunded portion (USD)
  status: ExpenseStatus;
  method: string | null;   // how it was paid
  festival: string | null;
  invoiceNumber: string;
};

const iso = (d: Date) => d.toISOString().slice(0, 10);
const round2 = (n: number) => Math.round(n * 100) / 100;
const shortId = (prefix: string, id: string) => `${prefix}-${id.slice(-8).toUpperCase()}`;

const METHOD_LABEL: Record<string, string> = {
  wallet: "Wallet Credit",
  razorpay: "Razorpay",
  paypal: "PayPal",
  stripe: "Stripe",
  cashfree: "Cashfree",
  card: "Credit / Debit Card",
  direct: "Card / Bank",
  plan: "Included with Plan",
  admin_grant: "Admin Grant",
};
const methodLabel = (v: string | null | undefined) => (v ? METHOD_LABEL[v] ?? v : null);

/**
 * Every dollar the organizer has actually paid out — membership & invite-credit
 * purchases, wallet-billed service charges, a self-bought streaming plan,
 * marketing-service bookings, prize payouts to creators, and anything logged by
 * hand on Add Transactions. Revenue (submission fees, ticket sales, donations)
 * is deliberately excluded — this is the outgoing side only.
 *
 * Amounts are normalised to USD; marketing bookings and prize payouts can be
 * priced in the festival's own currency, everything else is USD-native.
 */
export async function getOrganizerExpenses(organizerId: string): Promise<OrganizerExpense[]> {
  const [memberships, creditPurchases, walletAdjustments, streamingPlan, marketingBookings, prizePayouts, manualTxns] =
    await Promise.all([
      prisma.membershipSubscription.findMany({
        where: { userId: organizerId, role: "organizer" },
        orderBy: { purchasedAt: "desc" },
      }),
      prisma.inviteCreditPurchase.findMany({
        where: { organizerId, amount: { gt: 0 } },
        orderBy: { purchasedAt: "desc" },
      }),
      prisma.walletAdjustment.findMany({
        where: { userId: organizerId, role: "organizer", delta: { gt: 0 } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.organizerStreamingPlan.findUnique({ where: { organizerId } }),
      prisma.marketingBooking.findMany({
        where: { userId: organizerId, role: "organizer" },
        include: { service: { select: { title: true } }, festival: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.creatorEarning.findMany({
        where: { festival: { organizerId } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.organizerTransaction.findMany({
        where: {
          organizerId,
          type: { in: ["Marketing Services", "Design Services", "Membership Plans", "Awards/Prize Amount"] },
          status: { in: ["Paid", "Processing", "Refunded", "Failed"] },
        },
        orderBy: { date: "desc" },
      }),
    ]);

  // FX — resolve every non-USD currency touched by marketing bookings / prize
  // payouts once, then reuse. Fail closed if any non-USD rate is unavailable.
  const currencies = new Set<string>([
    ...marketingBookings.map((b) => parseCurrencyCode(b.currency)),
    ...prizePayouts.map((p) => parseCurrencyCode(p.currency)),
  ]);
  const usdRates = new Map<string, number>([["USD", 1]]);
  const missingCurrencies: string[] = [];
  await Promise.all(
    [...currencies].filter((c) => c !== "USD").map(async (c) => {
      const rate = await getExchangeRate(c, "USD");
      if (!rate || !Number.isFinite(rate) || rate <= 0) {
        missingCurrencies.push(c);
        return;
      }
      usdRates.set(c, rate);
    }),
  );
  if (missingCurrencies.length > 0) {
    throw new OrganizerExpenseRateUnavailableError(missingCurrencies);
  }
  const toUsd = (amount: number, currency: string) => {
    const rate = usdRates.get(parseCurrencyCode(currency));
    if (rate === undefined) throw new OrganizerExpenseRateUnavailableError([parseCurrencyCode(currency)]);
    return round2(amount * rate);
  };

  const rows: OrganizerExpense[] = [];

  for (const m of memberships) {
    const gross = Number(m.amount);
    const refund = Number(m.refundAmount ?? 0);
    rows.push({
      id: shortId("MEMB", m.id),
      date: iso(m.purchasedAt),
      type: "Membership Plan",
      details: `${planLabel(m.planId as PlanId)} — ${m.billing === "annual" ? "Annual" : "Monthly"}${m.couponCode ? ` · ${m.couponCode}` : ""}`,
      grossAmount: round2(gross),
      refundAmount: round2(refund),
      amount: round2(gross - refund),
      status: refund > 0 ? "Refunded" : "Paid",
      method: methodLabel(m.paidVia),
      festival: null,
      invoiceNumber: shortId("MEMB", m.id),
    });
  }

  for (const c of creditPurchases) {
    const gross = Number(c.amount);
    rows.push({
      id: shortId("CRD", c.id),
      date: iso(c.purchasedAt),
      type: "Invite Credits",
      details: `${c.credits} Submitter Invite Credits (${c.billing === "annual" ? "1-Year" : "30-Day"} Validity)`,
      grossAmount: round2(gross),
      refundAmount: 0,
      amount: round2(gross),
      status: "Paid",
      method: methodLabel(c.paidVia),
      festival: null,
      invoiceNumber: shortId("CRD", c.id),
    });
  }

  for (const w of walletAdjustments) {
    if (isLegacyStreamingPlanWalletRow(w.reason)) continue;
    const gross = Number(w.delta);
    rows.push({
      id: shortId("WAL", w.id),
      date: iso(w.createdAt),
      type: "Service Charge",
      details: w.reason,
      grossAmount: round2(gross),
      refundAmount: 0,
      amount: round2(gross),
      status: "Paid",
      method: "Wallet Debit",
      festival: null,
      invoiceNumber: shortId("WAL", w.id),
    });
  }

  if (streamingPlan && streamingPlan.paidVia !== "admin_grant" && Number(streamingPlan.price) > 0) {
    const gross = Number(streamingPlan.price);
    rows.push({
      id: shortId("STR", streamingPlan.id),
      date: iso(streamingPlan.purchasedAt),
      type: "Streaming Plan",
      details: `${streamingPlan.planId.charAt(0).toUpperCase()}${streamingPlan.planId.slice(1)} — ${streamingPlan.storageGB} GB storage`,
      grossAmount: round2(gross),
      refundAmount: 0,
      amount: round2(gross),
      status: "Paid",
      method: methodLabel(streamingPlan.paidVia),
      festival: null,
      invoiceNumber: shortId("STR", streamingPlan.id),
    });
  }

  for (const b of marketingBookings) {
    const base = Number(b.price) + (b.requiresUpgrade ? Number(b.upgradeAddOn ?? 0) : 0);
    const gross = toUsd(base, b.currency);
    // pending → payment collected, awaiting admin review; approved → live;
    // rejected / cancelled → the collected amount is returned.
    const status: ExpenseStatus =
      b.status === "approved" ? "Paid" : b.status === "pending" ? "Processing" : "Refunded";
    rows.push({
      id: shortId("MKT", b.id),
      date: iso(b.createdAt),
      type: "Marketing Service",
      details: `${b.service.title} — ${b.tierLabel} (${b.unit})${b.festival?.name ? ` · ${b.festival.name}` : ""}`,
      grossAmount: gross,
      refundAmount: status === "Refunded" ? gross : 0,
      amount: status === "Refunded" ? 0 : gross,
      status,
      method: methodLabel(b.paidVia),
      festival: b.festival?.name ?? null,
      invoiceNumber: shortId("MKT", b.id),
    });
  }

  for (const p of prizePayouts) {
    const gross = toUsd(Number(p.grossAmount), p.currency);
    rows.push({
      id: shortId("PRZ", p.id),
      date: iso(p.createdAt),
      type: "Prize Payout",
      details: `${p.projectTitle} — ${p.festivalName}`,
      grossAmount: gross,
      refundAmount: 0,
      amount: gross,
      status: "Paid",
      method: methodLabel(p.paidVia),
      festival: p.festivalName,
      invoiceNumber: shortId("PRZ", p.id),
    });
  }

  for (const t of manualTxns) {
    const gross = Number(t.amount);
    const status = (["Paid", "Processing", "Failed", "Refunded"].includes(t.status) ? t.status : "Paid") as ExpenseStatus;
    rows.push({
      id: shortId("MAN", t.id),
      date: iso(t.date),
      type: t.type === "Awards/Prize Amount" ? "Prize Payout" : t.type === "Membership Plans" ? "Membership Plan" : t.type.replace(/s$/, ""),
      details: t.project,
      grossAmount: round2(gross),
      refundAmount: status === "Refunded" ? round2(gross) : 0,
      amount: status === "Refunded" || status === "Failed" ? 0 : round2(gross),
      status,
      method: "Off-platform",
      festival: t.festival ?? null,
      invoiceNumber: shortId("MAN", t.id),
    });
  }

  return rows.sort((a, b) => b.date.localeCompare(a.date));
}
