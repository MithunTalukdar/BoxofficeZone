import { prisma } from "@/lib/auth";
import { getOrganizerFestival } from "@/lib/organizer-auth";
import { planLabel, type PlanId } from "@/lib/membership";
import { parseCurrencyCode } from "@/lib/currency";
import { getExchangeRate } from "@/lib/server/geo-currency";
import { computeOrganizerBalance, type Txn } from "@/lib/server/organizer-payout-math";
import { isLegacyStreamingPlanWalletRow } from "@/lib/server/legacy-wallet-rows";
import { trackingLabel } from "@/lib/tracking-code";

function money(n: number) {
  return `$${n.toFixed(2)}`;
}
function iso(d: Date) {
  return d.toISOString().slice(0, 10);
}

// Every transaction the organizer dashboard can show, backed by real records:
//  - Submission Fees: revenue from Submission.totalPaid (creators paying to submit)
//  - Ticket Sales: revenue from TicketOrder.total (audience buying tickets)
//  - Donations: revenue from Donation.amount (festival page donate checkout)
//  - Membership Plans: the organizer's own MembershipSubscription purchases (an expense)
//  - Service Charges: misc paid features billed to the organizer's wallet (WalletAdjustment)
//  - On-Demand Payout: self-service withdrawal requests (OrganizerPayoutRequest)
//  - Everything else (Marketing/Design Services, Awards/Prize payouts, or anything the
//    organizer paid/received outside the platform): OrganizerTransaction, entered by
//    hand via Add Transactions — there's no automatic source for these amounts.
//
// Extracted from the route so server-side code that needs the same ledger
// (the on-demand payout balance check, for one) doesn't have to make an
// internal HTTP call to itself.
//
// includePaidOut: by default this is the LIVE ledger — revenue rows already
// claimed by a Payout are left out, which is what every balance/payout
// calculation needs. The dashboard Finance Report passes true to get full
// revenue history instead, so a period's revenue doesn't vanish once it's
// been paid out; those rows come back with status "Paid". Never pass true
// into balance math (computeOrganizerBalance) — it would double-count.
export class OrganizerTransactionRateUnavailableError extends Error {
  readonly code = "RATE_UNAVAILABLE";
  constructor(currencies: string[]) {
    super(`Exchange rate unavailable for ${currencies.join(", ")}.`);
    this.name = "OrganizerTransactionRateUnavailableError";
  }
}

export async function buildOrganizerTransactions(
  organizerId: string,
  opts: { includePaidOut?: boolean } = {},
): Promise<Txn[]> {
  const festival = await getOrganizerFestival(organizerId);
  const unpaidOnly = opts.includePaidOut ? {} : { payoutId: null };

  const [submissions, ticketOrders, donations, memberships, walletAdjustments, manualTxns, creditPurchases, payoutRequests, streamingPlan] = await Promise.all([
    prisma.submission.findMany({
      // payoutId: null — once a submission's revenue is claimed by a real
      // Payout it drops out of this live ledger entirely; its history lives
      // in the Payout record instead (see src/lib/server/payouts.ts).
      where: { organizerId, totalPaid: { gt: 0 }, ...unpaidOnly },
      include: { project: true, creator: true, categoryFees: { orderBy: { sortOrder: "asc" } }, festival: { select: { name: true } } },
      orderBy: { submittedAt: "desc" },
    }),
    festival
      ? prisma.ticketOrder.findMany({
          // The live ledger drives payout/balance math, and only online-checkout
          // sales are payout-eligible — Box Office (manual Cash/Online/Free) sales
          // never are. The full-history view (Finance Report) keeps them as revenue.
          where: { festivalId: festival.id, ...unpaidOnly, ...(opts.includePaidOut ? {} : { source: "checkout" }) },
          include: { ticketType: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
    festival
      ? prisma.donation.findMany({
          where: { festivalId: festival.id, ...unpaidOnly },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
    prisma.membershipSubscription.findMany({
      where: { userId: organizerId, role: "organizer" },
      orderBy: { purchasedAt: "desc" },
    }),
    prisma.walletAdjustment.findMany({
      where: { userId: organizerId, role: "organizer" },
      orderBy: { createdAt: "desc" },
    }),
    prisma.organizerTransaction.findMany({
      where: { organizerId },
      orderBy: { date: "desc" },
    }),
    prisma.inviteCreditPurchase.findMany({
      where: { organizerId },
      orderBy: { purchasedAt: "desc" },
    }),
    // Only "Processing" (not yet actioned by admin) reserves against the
    // live balance here — once approved/paid/rejected, the underlying
    // revenue rows have already been claimed or released (see
    // src/lib/server/payouts.ts), so counting this too would double up.
    // Full history (any status) is available via the real Payout list,
    // GET /api/v1/organizer/payouts.
    prisma.organizerPayoutRequest.findMany({
      where: { organizerId, status: "Processing" },
      orderBy: { requestedAt: "desc" },
    }),
    // The self-bought Built-in Player storage plan. Listed straight from its
    // own row rather than through a WalletAdjustment, so it shows up whichever
    // way it was paid for — Razorpay, PayPal or wallet Pay Later.
    prisma.organizerStreamingPlan.findUnique({ where: { organizerId } }),
  ]);

  // Submission fees, ticket sales, and donations are each stored in whatever
  // currency the source festival is priced in (Festival.currency can be
  // INR, EUR, etc., not just USD — see src/lib/currency.ts) — but every
  // other transaction type here (membership, wallet, invite credits, manual
  // entries, on-demand payouts) is genuinely USD-only. Converting these
  // three to USD before formatting keeps the whole ledger (and the payout
  // math built on top of it) in one consistent currency, instead of
  // silently treating e.g. ₹8,300 as $8,300.
  const sourceCurrencies = new Set<string>([
    ...submissions.map((s) => parseCurrencyCode(s.currency)),
    ...ticketOrders.map((o) => parseCurrencyCode(o.currency)),
    ...donations.map((d) => parseCurrencyCode(d.currency)),
  ]);
  const usdRates = new Map<string, number>([["USD", 1]]);
  const missingCurrencies: string[] = [];
  await Promise.all(
    [...sourceCurrencies].filter((c) => c !== "USD").map(async (c) => {
      const rate = await getExchangeRate(c, "USD");
      if (!rate || !Number.isFinite(rate) || rate <= 0) {
        missingCurrencies.push(c);
        return;
      }
      usdRates.set(c, rate);
    }),
  );
  if (missingCurrencies.length > 0) {
    throw new OrganizerTransactionRateUnavailableError(missingCurrencies);
  }
  const toUsd = (amount: number, currency: string) => {
    const rate = usdRates.get(parseCurrencyCode(currency));
    if (rate === undefined) throw new OrganizerTransactionRateUnavailableError([parseCurrencyCode(currency)]);
    return Math.round(amount * rate * 100) / 100;
  };

  const submissionTxns = submissions.map((s) => {
    const gross = toUsd(Number(s.totalPaid), s.currency);
    const fee = toUsd(Number(s.platformFeeAmount), s.currency);
    const net = toUsd(Number(s.organizerNet), s.currency);
    const pct = Number(s.platformFeePct);
    const lineItems: { label: string; amount: number; note?: string }[] = s.categoryFees.map((c) => ({
      label: c.categoryName,
      amount: toUsd(Number(c.amount), s.currency),
      note: c.note ?? undefined,
    }));
    if (fee > 0) lineItems.push({ label: `BoxOfficeZone ${pct}%`, amount: -fee });
    return {
      id: `SUB-${s.trackingCode ?? s.trackingNumber}`,
      date: iso(s.submittedAt),
      type: "Submission Fees" as const,
      project: `${s.creator.name} — ${s.project.title}`,
      festival: s.festival.name,
      amount: money(gross),
      platformFee: fee,
      platformFeePct: pct,
      netAmount: net,
      // "Collected" — BoxOfficeZone has the money; it hasn't been paid out
      // to the organizer yet (this row wouldn't be here at all once it is,
      // see the payoutId: null filter above).
      // "Paid" only appears in the includePaidOut (full history) ledger.
      status: (s.payoutId ? "Paid" : "Collected") as "Paid" | "Collected",
      invoiceNumber: trackingLabel(s),
      buyerName: s.creator.name,
      buyerEmail: s.creator.email,
      buyerPhone: s.phone ?? undefined,
      buyerAddress: [s.address, s.city, s.country].filter(Boolean).join(", ") || undefined,
      lineItems,
      discountCode: s.discountCode ?? undefined,
      discountAmount: s.discountAmount ? toUsd(Number(s.discountAmount), s.currency) : undefined,
    };
  });

  const ticketTxns = ticketOrders.map((o) => {
    // o.total/o.quantity are always the ORIGINAL purchase — never shrunk by a
    // refund (see the schema comment on TicketOrder.refundedQuantity) — shown
    // here in full, same as a Donation/Membership row, so a refunded sale
    // still reads as what it originally sold for rather than $0.
    const gross = toUsd(Number(o.total), o.currency);
    const activeQuantity = o.quantity - o.refundedQuantity;
    // Prorated (not the raw remaining field, which no longer exists) —
    // how much of this sale is still active/unrefunded, used by the payout
    // math instead of `gross` so a partial refund isn't double-counted.
    const activeAmount = o.quantity > 0 ? Math.round(gross * (activeQuantity / o.quantity) * 100) / 100 : 0;
    const fee = toUsd(Number(o.platformFeeAmount), o.currency);
    const net = toUsd(Number(o.organizerNet), o.currency);
    const pct = Number(o.platformFeePct);
    const lineItems = [{ label: `${o.ticketType.name} × ${o.quantity}`, amount: gross }];
    if (fee > 0) {
      lineItems.push({
        label: o.feePassedToBuyer ? `BoxOfficeZone ${pct}% (paid by buyer)` : `BoxOfficeZone ${pct}%`,
        amount: o.feePassedToBuyer ? 0 : -fee,
      });
    }
    return {
      id: `TKT-${o.id.slice(-8).toUpperCase()}`,
      date: iso(o.createdAt),
      type: "Ticket Sales" as const,
      project: `${o.buyerName} — ${o.ticketType.name}`,
      festival: festival!.name,
      amount: money(gross),
      activeAmount,
      // What BoxOfficeZone kept and what the organizer nets from this sale —
      // real per-order figures, surfaced in the transaction detail and used
      // by the payout math instead of a flat estimate.
      platformFee: fee,
      platformFeePct: pct,
      netAmount: net,
      status: (o.status === "Refunded" ? "Refunded" : o.status !== "Confirmed" ? "Partially Refunded" : o.payoutId ? "Paid" : "Collected") as "Paid" | "Collected" | "Refunded" | "Partially Refunded",
      invoiceNumber: `TKT-${o.id.slice(-8).toUpperCase()}`,
      buyerName: o.buyerName,
      buyerEmail: o.buyerEmail,
      buyerPhone: o.buyerPhone ?? undefined,
      lineItems,
      discountCode: o.discountCode ?? undefined,
    };
  });

  const donationTxns = donations.map((d) => ({
    id: `DON-${d.id.slice(-8).toUpperCase()}`,
    date: iso(d.createdAt),
    type: "Donations" as const,
    project: d.donorName || "Anonymous donor",
    festival: festival!.name,
    amount: money(toUsd(Number(d.amount), d.currency)),
    status: (d.status === "Refunded" ? "Refunded" : d.payoutId ? "Paid" : "Collected") as "Paid" | "Collected" | "Refunded",
    invoiceNumber: d.bookingRef,
    buyerName: d.donorName ?? undefined,
    buyerEmail: d.donorEmail ?? undefined,
    lineItems: [{ label: "Donation", amount: toUsd(Number(d.amount), d.currency), note: d.message ?? undefined }],
  }));

  // "Account" for the festival column below (memberships, wallet charges,
  // invite credits, on-demand payouts) — these are charges to the
  // organizer's own BoxOfficeZone account, not revenue/spend tied to any
  // specific festival they run, so there's no real festival name to show.
  // ("BoxOfficeZone" was used here previously, which read as if it were
  // itself one of the organizer's festivals — it isn't, it's the platform.)
  const membershipTxns = memberships.map((m) => ({
    id: `INV-${m.id.slice(-8).toUpperCase()}`,
    date: iso(m.purchasedAt),
    type: "Membership Plans" as const,
    project: `${planLabel(m.planId as PlanId)} — ${m.billing === "annual" ? "Annual" : "Monthly"}`,
    festival: "Account",
    amount: money(Number(m.amount)),
    status: (m.refundAmount ? "Refunded" : "Paid") as "Refunded" | "Paid",
    invoiceNumber: `INV-${m.id.slice(-8).toUpperCase()}`,
    lineItems: [{ label: `${planLabel(m.planId as PlanId)} Membership (${m.billing})`, amount: Number(m.amount) }],
    discountCode: m.couponCode ?? undefined,
  }));

  const walletTxns = walletAdjustments
    .filter((w) => !isLegacyStreamingPlanWalletRow(w.reason))
    .map((w) => ({
    id: `WAL-${w.id.slice(-8).toUpperCase()}`,
    date: iso(w.createdAt),
    type: "Service Charges" as const,
    project: w.reason,
    festival: "Account",
    amount: money(Number(w.delta)),
    status: "Paid" as const,
    invoiceNumber: `WAL-${w.id.slice(-8).toUpperCase()}`,
    lineItems: [{ label: w.reason, amount: Number(w.delta) }],
  }));

  const manualTxnsMapped = manualTxns.map((t) => ({
    id: `MAN-${t.id.slice(-8).toUpperCase()}`,
    date: iso(t.date),
    type: t.type as "Submission Fees" | "Ticket Sales" | "Marketing Services" | "Design Services" | "Membership Plans" | "Awards/Prize Amount",
    project: t.project,
    festival: t.festival ?? "Account",
    amount: money(Number(t.amount)),
    status: t.status as "Received" | "Paid" | "Refunded" | "Processing",
    invoiceNumber: `MAN-${t.id.slice(-8).toUpperCase()}`,
    lineItems: [{ label: t.project, amount: Number(t.amount) }],
  }));

  const creditPurchaseTxns = creditPurchases.map((c) => ({
    id: `CRD-${c.id.slice(-8).toUpperCase()}`,
    date: iso(c.purchasedAt),
    type: "Invite Credits" as const,
    project: `${c.credits} Submitter Invite Credits (${c.billing === "annual" ? "1-Year" : "30-Day"} Validity)`,
    festival: "Account",
    amount: money(Number(c.amount)),
    status: "Paid" as const,
    invoiceNumber: `CRD-${c.id.slice(-8).toUpperCase()}`,
    lineItems: [{ label: `${c.credits} Submitter Invite Credits`, amount: Number(c.amount) }],
  }));

  const payoutRequestTxns = payoutRequests.map((r) => ({
    id: `PAYOUT-${r.id.slice(-8).toUpperCase()}`,
    date: iso(r.requestedAt),
    type: "On-Demand Payout" as const,
    project: "On-Demand Payout Request",
    festival: "Account",
    // Negative — money leaving the payable pool, same convention as a
    // wallet debit.
    amount: money(-Number(r.netAmount)),
    // Filtered to status: "Processing" above, so this is always Processing.
    status: "Processing" as const,
    invoiceNumber: `PAYOUT-${r.id.slice(-8).toUpperCase()}`,
    reserveAmount: Number(r.amount),
    lineItems: [
      { label: "Requested amount", amount: Number(r.amount) },
      { label: `On-demand fee (${Number(r.feePct)}%)`, amount: -Number(r.feeAmount) },
    ],
  }));

  // An admin-granted plan costs nothing and isn't a transaction.
  const streamingPlanTxns =
    streamingPlan && streamingPlan.paidVia !== "admin_grant" && Number(streamingPlan.price) > 0
      ? [{
          id: `STR-${streamingPlan.id.slice(-8).toUpperCase()}`,
          date: iso(streamingPlan.purchasedAt),
          type: "Service Charges" as const,
          project: `${streamingPlan.planId.charAt(0).toUpperCase()}${streamingPlan.planId.slice(1)} Streaming Plan (${streamingPlan.storageGB} GB)`,
          festival: "Account",
          amount: money(Number(streamingPlan.price)),
          status: "Paid" as const,
          invoiceNumber: `STR-${streamingPlan.id.slice(-8).toUpperCase()}`,
          lineItems: [{ label: `${streamingPlan.storageGB} GB of streaming storage`, amount: Number(streamingPlan.price) }],
        }]
      : [];

  const transactions = [...submissionTxns, ...ticketTxns, ...donationTxns, ...membershipTxns, ...creditPurchaseTxns, ...walletTxns, ...streamingPlanTxns, ...manualTxnsMapped, ...payoutRequestTxns]
    .sort((a, b) => b.date.localeCompare(a.date));

  return transactions;
}

// The organizer's real, server-authoritative available/pending balance —
// never trust a client-supplied "available balance" figure (e.g. when
// validating an on-demand payout request).
export async function getOrganizerAvailableBalance(organizerId: string): Promise<{ availableBalance: number; pendingBalance: number }> {
  const [transactions, user] = await Promise.all([
    buildOrganizerTransactions(organizerId),
    prisma.user.findUniqueOrThrow({ where: { id: organizerId }, select: { organizerWalletDebt: true } }),
  ]);
  return computeOrganizerBalance(transactions, Number(user.organizerWalletDebt));
}
