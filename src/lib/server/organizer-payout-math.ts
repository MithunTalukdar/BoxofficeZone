// Pure, framework-free payout math shared by the organizer dashboard's
// client components (via re-export from
// src/app/organizer-dashboard/components/orgTransactionsShared.tsx) AND
// server-side API routes (which can't import that file — it's "use client"
// and pulls in jspdf). Keep everything here free of React/DOM/browser APIs.

// Organizer transactions — revenue from submission fees & ticket sales, plus
// the organizer's own spend on memberships and misc wallet-billed service
// charges, plus (see "On-Demand Payout") self-service withdrawals.
//
// Status vocabulary is direction-aware so it never reads as "the organizer
// paid a submission fee":
//   - Revenue the organizer collects (Submission Fees, Ticket Sales)  → "Received" / "Processing" / "Refunded"
//   - Money the organizer actually pays out (Membership Plans, Service Charges, On-Demand Payout) → "Paid" / "Refunded"
export type Txn = {
  id: string;
  date: string;
  type: "Submission Fees" | "Ticket Sales" | "Donations" | "Membership Plans" | "Invite Credits" | "Service Charges" | "Marketing Services" | "Design Services" | "Awards/Prize Amount" | "On-Demand Payout";
  project: string;
  festival: string;
  amount: string;
  status: "Collected" | "Received" | "Paid" | "Refunded" | "Partially Refunded" | "Processing";
  invoiceNumber: string;
  buyerName?: string;
  buyerEmail?: string;
  buyerPhone?: string;
  buyerAddress?: string;
  lineItems?: { label: string; amount: number; note?: string }[];
  discountCode?: string;
  discountAmount?: number;
  // Ticket Sales / Submission Fees — the real BoxOfficeZone fee kept on this
  // record and the organizer's net of it (USD). Absent/0 for free tickets,
  // free submissions and Standard-tier hosts. When present, the payout math
  // uses `platformFee` instead of the flat COMMISSION_RATE estimate here.
  platformFee?: number;
  platformFeePct?: number;
  netAmount?: number;
  // Ticket Sales only — how much of `amount` is still active (not yet
  // refunded); `amount` itself always stays the original sale's full face
  // value (see the schema comment on TicketOrder.refundedQuantity). Falls
  // back to the status-based Refunded/not-Refunded read for every other
  // type, which never has a partial-refund concept.
  activeAmount?: number;
  // On-Demand Payout only — the gross amount this request will actually
  // claim from unclaimed revenue on approval (before the on-demand fee).
  // `amount` on this txn type is the *net* figure (money leaving the
  // payable pool), which understates what's really reserved by the fee —
  // this is what computeOrganizerBalance reserves against Available.
  reserveAmount?: number;
};

export type RevenueLineItem = { reason: string; amount: number; withdrawn: boolean };

export type PayoutPeriod = {
  key: string;
  label: string;
  transactions: Txn[];
  status: "Received" | "Processing";
  date: string;
};

export type PayoutFrequency = "monthly" | "weekly";

export const COMMISSION_RATE = 0.05;
export const MIN_PAYOUT_THRESHOLD = 100;
export const AUTO_WITHDRAW_THRESHOLD = 50;

export function parseAmount(amount: string) {
  return parseFloat(amount.replace(/[^0-9.-]/g, "")) || 0;
}

export function formatCurrency(amount: number) {
  const abs = Math.abs(amount).toFixed(2);
  return amount < 0 ? `-$${abs}` : `$${abs}`;
}

export function getMonthKey(dateISO: string) {
  return dateISO.slice(0, 7);
}

export function getWeekStart(dateISO: string) {
  const d = new Date(`${dateISO}T00:00:00`);
  const day = d.getDay();
  const diff = (day === 0 ? -6 : 1) - day;
  d.setDate(d.getDate() + diff);
  return d.toISOString().slice(0, 10);
}

export function formatDateLabel(dateISO: string) {
  return new Date(`${dateISO}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// Submission fees, ticket sales, and donations are organizer payout revenue —
// marketing/design spend, membership purchases, on-demand withdrawals, and
// misc wallet-billed service charges are the organizer's own outgoing money,
// never part of what gets paid out to the organizer.
const PAYOUT_REVENUE_TYPES = new Set(["Submission Fees", "Ticket Sales", "Donations"]);

export function getTransactionReason(t: Txn) {
  if (t.status === "Refunded") return `Refunded — "${t.project}", not part of this payout`;
  if (t.status === "Partially Refunded") return `Partially refunded — "${t.project}", only the remaining amount counts toward this payout`;
  return `${t.type} — "${t.project}"`;
}

export function getPayoutSummary(transactions: Txn[]) {
  const byType = new Map<string, { received: number; entries: RevenueLineItem[] }>();
  let grossRevenue = 0;
  let membership = 0;
  let withdrawals = 0;
  let commission = 0;

  for (const t of transactions) {
    if (t.type === "Membership Plans") {
      // A membership purchase (billed for whatever cycle was chosen — the
      // full year if annual, a single month if monthly) is deducted straight
      // from the payout it falls in, since that's what settles the wallet
      // debt when the plan was bought with Pay Later.
      membership += parseAmount(t.amount);
      continue;
    }
    if (t.type === "On-Demand Payout") {
      // Stored as a negative amount (money leaving the payable pool) — track
      // the magnitude as a deduction, same shape as the membership branch.
      withdrawals += Math.abs(parseAmount(t.amount));
      continue;
    }
    if (!PAYOUT_REVENUE_TYPES.has(t.type)) continue;
    const originalAmount = parseAmount(t.amount);
    const withdrawn = t.status === "Refunded";
    // Ticket Sales carries its own prorated activeAmount (partial refunds
    // are possible there); every other revenue type is all-or-nothing, so it
    // falls back to the full amount unless fully Refunded.
    const activeAmount = t.activeAmount ?? (withdrawn ? 0 : originalAmount);
    const entry = byType.get(t.type) ?? { received: 0, entries: [] };
    entry.entries.push({ reason: getTransactionReason(t), amount: originalAmount, withdrawn });
    // A refunded (in full or in part) amount was never earned, so only the
    // still-active portion adds to the total — shown in the reason above
    // purely so it's visible, never as a payout deduction.
    if (activeAmount !== 0) {
      entry.received += activeAmount;
      grossRevenue += activeAmount;
      // Ticket sales and submission fees carry their real, per-record
      // BoxOfficeZone fee (snapshotted at purchase time from the festival's
      // actual plan tier), prorated by the same active share as the revenue
      // itself on a partial refund. A manually-logged Ticket Sales/
      // Submission Fees entry (Add Transaction — money that moved outside
      // the platform's own checkout, so there's no real TicketOrder/
      // Submission row and nothing was ever collected through
      // BoxOfficeZone) carries none — treat it as 0 rather than guessing
      // with the flat estimate, since inventing a charge here would deduct a
      // "fee" BoxOfficeZone never actually took. Only types with no
      // per-record fee concept at all (Donations) still use the flat estimate.
      if (t.type === "Ticket Sales" || t.type === "Submission Fees") {
        commission += (t.platformFee ?? 0) * (originalAmount !== 0 ? activeAmount / originalAmount : 0);
      } else {
        commission += activeAmount * COMMISSION_RATE;
      }
    }
    byType.set(t.type, entry);
  }

  const netPayout = grossRevenue - commission - membership - withdrawals;

  return { byType, grossRevenue, commission, membership, withdrawals, netPayout };
}

// Groups transactions into monthly/weekly buckets, then rolls buckets forward
// until the accumulated net payout reaches the minimum before it counts as a
// payout — so there's never a $0 (or sub-minimum) payout in the list.
// `includeDeductions` additionally finalizes a period that's a pure deduction
// (a membership purchase or on-demand withdrawal with no revenue alongside
// it) right away instead of leaving it hidden until future revenue arrives —
// used for wallet/withdrawal history, not the revenue-focused Payouts list.
//
// The $100 threshold and the trailing "pending" remainder are both decided
// on revenue alone (gross submission-fee/ticket-sale income, net of
// commission) — never netted against a membership charge or withdrawal that
// happens to fall in the same window. That deduction still shows up as a
// line item once a bucket actually finalizes into a payout (real money
// changing hands), but a bucket that HASN'T finalized yet represents revenue
// that's simply still accumulating — it can't go negative, and a stray
// deduction shouldn't be able to suppress or delay it crossing the
// threshold. The membership debt itself is already tracked for real,
// separately, as the account's wallet-debt ledger (see Total Available
// Balance / computeOrganizerBalance below).
export function buildPayouts(transactions: Txn[], frequency: PayoutFrequency, threshold: number = MIN_PAYOUT_THRESHOLD, includeDeductions: boolean = false): { payouts: PayoutPeriod[]; pendingBalance: number; pendingTxnCount: number } {
  const map = new Map<string, Txn[]>();
  for (const t of transactions) {
    const key = frequency === "monthly" ? getMonthKey(t.date) : getWeekStart(t.date);
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(t);
  }
  const periodKeysAsc = Array.from(map.keys()).sort((a, b) => a.localeCompare(b));

  const payouts: PayoutPeriod[] = [];
  let bucketTxns: Txn[] = [];

  for (const key of periodKeysAsc) {
    bucketTxns = bucketTxns.concat(map.get(key)!);
    const bucketSummary = getPayoutSummary(bucketTxns);
    const pendingRevenue = bucketSummary.grossRevenue - bucketSummary.commission;
    const isPureDeduction = includeDeductions && bucketSummary.grossRevenue === 0 && (bucketSummary.membership > 0 || bucketSummary.withdrawals > 0);
    if (pendingRevenue >= threshold || isPureDeduction) {
      const sorted = [...bucketTxns].sort((a, b) => b.date.localeCompare(a.date));
      const dates = bucketTxns.map(t => t.date).sort();
      const startDate = dates[0];
      const endDate = dates[dates.length - 1];
      const status: "Received" | "Processing" = bucketTxns.some(t => t.status === "Processing") ? "Processing" : "Received";
      payouts.push({
        key: `${startDate}_${endDate}`,
        label: startDate === endDate ? formatDateLabel(startDate) : `${formatDateLabel(startDate)} – ${formatDateLabel(endDate)}`,
        transactions: sorted,
        status,
        date: sorted[0].date,
      });
      bucketTxns = [];
    }
  }

  const pendingSummary = getPayoutSummary(bucketTxns);
  const pendingBalance = pendingSummary.grossRevenue - pendingSummary.commission;
  payouts.sort((a, b) => b.date.localeCompare(a.date));

  return { payouts, pendingBalance, pendingTxnCount: bucketTxns.length };
}

// The organizer's real available/pending balance — built on the platform's
// actual, fixed monthly payout cadence (never whichever schedule a UI
// happens to be previewing). Available is the pot that's actually ready to
// be disbursed; wallet debt (unpaid Pay Later membership/invite-credit
// purchases) is settled from it first, and only once Available is used up
// entirely does the remainder reduce Pending too. A straight extraction of
// the calc that used to live inline in OrgPayoutsPanel.tsx.
export function computeOrganizerBalance(transactions: Txn[], membershipDebt: number): { availableBalance: number; pendingBalance: number } {
  const { payouts: settledPayouts, pendingBalance: collectedPending } = buildPayouts(transactions, "monthly");
  const settledRevenue = settledPayouts.reduce((sum, p) => {
    const s = getPayoutSummary(p.transactions);
    return sum + (s.grossRevenue - s.commission);
  }, 0);

  // On-demand payout requests still awaiting admin action (Processing) have
  // already promised this money to the organizer — reserve it out of
  // Available immediately so a second request can't be submitted against
  // funds that are already spoken for. Reserve the gross request amount
  // (what approval will actually claim from unclaimed revenue), not the
  // smaller net-of-fee figure the request will eventually pay out.
  const pendingWithdrawals = transactions
    .filter((t) => t.type === "On-Demand Payout")
    .reduce((sum, t) => sum + (t.reserveAmount ?? Math.abs(parseAmount(t.amount))), 0);

  let availableBalance = Math.round((settledRevenue - membershipDebt - pendingWithdrawals) * 100) / 100;
  let pendingBalance = Math.round(collectedPending * 100) / 100;
  if (availableBalance < 0) {
    pendingBalance = Math.round((pendingBalance + availableBalance) * 100) / 100;
    availableBalance = 0;
  }
  return { availableBalance, pendingBalance };
}
