"use client";

import { Fragment, useEffect, useState } from "react";
import {
  ExportModal, Pagination, STATUS_COLOR, DateRangeFilter, DEFAULT_DATE_FILTER, matchesDateFilter, type DateFilterValue,
  buildPayouts, getPayoutSummary, computeOrganizerBalance, PayoutDetailPanel, formatCurrency, useOrganizerTransactions,
  getAvailableYears, MIN_PAYOUT_THRESHOLD,
} from "./orgTransactionsShared";
import { useUser } from "@/context/UserContext";
import { downloadInvoicePdf } from "@/lib/invoice-pdf";
import Skeleton, { SkeletonTableRow } from "./Skeleton";

type PayoutOption = "all" | "monthly" | "ondemand" | "festival-end";

type RealPayout = {
  id: string;
  type: "monthly" | "festival_end" | "on_demand";
  periodLabel: string;
  festival: { name: string } | null;
  grossAmount: string | number;
  feeAmount: string | number;
  netAmount: string | number;
  method: "bank" | "paypal" | "upi" | "stripe" | "cashfree" | "card" | null;
  status: "Pending" | "Approved" | "Paid" | "Rejected";
  referenceNote: string | null;
  approvedAt: string | null;
  paidAt: string | null;
  rejectedAt: string | null;
  rejectedReason: string | null;
  createdAt: string;
};

const METHOD_LABEL: Record<string, string> = {
  bank: "Bank Transfer",
  paypal: "PayPal",
  upi: "UPI",
  stripe: "Stripe",
  cashfree: "Cashfree",
  card: "Credit / Debit Card",
};
const PAYOUT_STATUS_COLOR: Record<string, string> = {
  Pending: "bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400",
  Approved: "bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400",
  Paid: "bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400",
  Rejected: "bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400",
};

function downloadPayoutReceipt(p: RealPayout, organizerName: string, organizerEmail?: string) {
  downloadInvoicePdf({
    invoiceNumber: p.id.slice(-10).toUpperCase(),
    issuedDate: p.paidAt ?? p.createdAt,
    billedTo: { name: organizerName, email: organizerEmail },
    billedFrom: { name: "BoxOfficeZone" },
    projectTitle: `Payout — ${p.type === "on_demand" ? "On-Demand" : p.type === "festival_end" ? p.festival?.name ?? "Festival End" : p.periodLabel}`,
    lineItems: [{ label: "Revenue claimed", amount: Number(p.grossAmount) }],
    discount: Number(p.feeAmount) > 0 ? { label: "On-demand fee", amount: Number(p.feeAmount) } : undefined,
    total: Number(p.netAmount),
    notes: `Paid via ${METHOD_LABEL[p.method ?? ""] ?? "—"}${p.referenceNote ? ` — Ref: ${p.referenceNote}` : ""}.`,
  });
}

export default function OrgPayoutsPanel() {
  const { user } = useUser();
  const { transactions, loading: txnLoading, loadError: txnError, reload: reloadTxns } = useOrganizerTransactions();
  const [showExport, setShowExport] = useState(false);
  const [payoutOption, setPayoutOption] = useState<PayoutOption>("all");
  const [histSearch, setHistSearch] = useState("");
  const [histPage, setHistPage] = useState(1);
  const [histPerPage, setHistPerPage] = useState(5);
  const [histDateFilter, setHistDateFilter] = useState<DateFilterValue>(DEFAULT_DATE_FILTER);
  const [histStatus, setHistStatus] = useState<"all" | "Received" | "Processing">("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Payout History filters — the real, admin-processed settlement records
  // (distinct from the Wallet History table above, which is a live estimate
  // of revenue accruing toward eligibility, not proof anything was paid).
  const [payoutHistSearch, setPayoutHistSearch] = useState("");
  const [payoutHistPage, setPayoutHistPage] = useState(1);
  const [payoutHistPerPage, setPayoutHistPerPage] = useState(5);
  const [payoutHistDateFilter, setPayoutHistDateFilter] = useState<DateFilterValue>(DEFAULT_DATE_FILTER);
  const [payoutHistStatus, setPayoutHistStatus] = useState<"all" | "Pending" | "Approved" | "Paid" | "Rejected">("all");
  const [payoutHistType, setPayoutHistType] = useState<"all" | "monthly" | "festival_end" | "on_demand">("all");
  const [showPayoutExport, setShowPayoutExport] = useState(false);
  const [membershipDebt, setMembershipDebt] = useState(0);
  const [membershipLoading, setMembershipLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  // Both the wallet-debt figure the balance cards need and the transaction
  // list the table/payouts are built from load independently — treat the
  // page as loading until both are in, so the cards never flash a
  // confidently-formatted "$0.00 / No payouts found" zero-state that looks
  // like a real (if unlucky) answer instead of "still fetching".
  const dataLoading = txnLoading || membershipLoading;

  const [realPayouts, setRealPayouts] = useState<RealPayout[]>([]);
  const [realPayoutsLoading, setRealPayoutsLoading] = useState(true);

  const loadPayoutData = () => {
    setMembershipLoading(true);
    setRealPayoutsLoading(true);
    setLoadError("");
    const errs: string[] = [];
    const note = (msg: string) => {
      errs.push(msg);
      setLoadError(errs.join(" "));
    };
    fetch("/api/v1/organizer/membership")
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error?.message ?? "Couldn't load wallet balance.");
        setMembershipDebt(json?.data?.walletDebt ?? 0);
      })
      .catch((err) => {
        note(err instanceof Error && err.message ? err.message : "Couldn't load wallet balance.");
      })
      .finally(() => setMembershipLoading(false));
    fetch("/api/v1/organizer/payouts")
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error?.message ?? "Couldn't load payout history.");
        setRealPayouts(json?.data ?? []);
      })
      .catch((err) => {
        note(err instanceof Error && err.message ? err.message : "Couldn't load payout history.");
      })
      .finally(() => setRealPayoutsLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(loadPayoutData, 0);
    return () => clearTimeout(t);
  }, []);

  const payoutTypeLabel = (p: RealPayout) =>
    p.type === "on_demand" ? "On-Demand" : p.type === "festival_end" ? (p.festival?.name ?? "Festival End") : p.periodLabel;

  const filteredRealPayouts = realPayouts.filter((p) => {
    const matchesType = payoutHistType === "all" || p.type === payoutHistType;
    const matchesStatus = payoutHistStatus === "all" || p.status === payoutHistStatus;
    const matchesDate = matchesDateFilter(p.createdAt.slice(0, 10), payoutHistDateFilter);
    const search = payoutHistSearch.trim().toLowerCase();
    const matchesSearch =
      !search ||
      payoutTypeLabel(p).toLowerCase().includes(search) ||
      (p.method ?? "").toLowerCase().includes(search) ||
      (p.referenceNote ?? "").toLowerCase().includes(search);
    return matchesType && matchesStatus && matchesDate && matchesSearch;
  });
  const pagedRealPayouts = filteredRealPayouts.slice((payoutHistPage - 1) * payoutHistPerPage, payoutHistPage * payoutHistPerPage);

  const refundTransactions = transactions.filter(t => t.status === "Refunded");
  const refundSummary = getPayoutSummary(refundTransactions);

  // Every preference (All/Monthly/Festival End) runs on the platform's one
  // real payout cadence — "On-Demand" isn't a different bucketing frequency,
  // it's a filter down to the rows that came from a self-service on-demand
  // withdrawal. `includeDeductions` lets a withdrawal-only month finalize
  // into its own payout row immediately instead of waiting for revenue.
  const { payouts: allPayouts } = buildPayouts(transactions, "monthly", MIN_PAYOUT_THRESHOLD, true);
  const payouts = payoutOption === "ondemand"
    ? allPayouts.filter(p => p.transactions.some(t => t.type === "On-Demand Payout"))
    : allPayouts;

  // The two headline balance cards are the account's actual current
  // standing — always computed on the platform's real, fixed payout cadence
  // (monthly), never on whichever schedule the organizer is just previewing
  // in the table below via the Payout Options toggle. Wallet debt (unpaid
  // Pay Later membership/invite-credit purchases) is settled from Available
  // first; only once Available is used up does the remainder reduce Pending
  // too — see computeOrganizerBalance for the full breakdown.
  const { availableBalance, pendingBalance } = computeOrganizerBalance(transactions, membershipDebt);

  const filteredHist = payouts.filter(p => {
    const matchesStatus = histStatus === "all" || p.status === histStatus;
    const matchesDate = matchesDateFilter(p.date, histDateFilter);
    const search = histSearch.trim().toLowerCase();
    const matchesSearch = !search
      || p.label.toLowerCase().includes(search)
      || p.transactions.some(t => t.type.toLowerCase().includes(search));
    return matchesStatus && matchesDate && matchesSearch;
  });
  const pagedHist = filteredHist.slice((histPage - 1) * histPerPage, histPage * histPerPage);

  const payoutOptions: { key: PayoutOption; label: string; desc: string }[] = [
    { key: "all", label: "All Payouts", desc: "Every payout on your account, regardless of schedule" },
    { key: "monthly", label: "Monthly Payout", desc: "One consolidated payout within 7 days of each month" },
    { key: "ondemand", label: "On-Demand Payout", desc: "Payouts you requested on demand, net of the on-demand fee" },
    { key: "festival-end", label: "Festival End", desc: "One-time payout after submissions close for the festival" },
  ];

  return (
    <div className="space-y-6">
      {showExport && (
        <ExportModal
          onClose={() => setShowExport(false)}
          title="Payouts"
          filenamePrefix="payouts"
          headers={["Payout Period", "Payout Date", "Transactions", "Net Payout", "Status"]}
          getRows={(range) => filteredHist
            .filter(p => (!range.from || p.date >= range.from) && (!range.to || p.date <= range.to))
            .map(p => [p.label, p.date, String(p.transactions.length), formatCurrency(getPayoutSummary(p.transactions).netPayout), p.status])}
        />
      )}
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Payouts</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Track what BoxOfficeZone has collected on your behalf and what&apos;s actually been paid out to your Bank / PayPal / UPI / Stripe / Cashfree / Card.
        </p>
      </div>

      {(txnError || loadError) && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50/70 dark:bg-red-950/30 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          <span className="font-semibold">{[txnError, loadError].filter(Boolean).join(" ")}</span>
          <button type="button" onClick={() => { reloadTxns(); loadPayoutData(); }} className="px-3 py-1 rounded-lg border border-red-200 dark:border-red-800 font-bold hover:bg-red-100/60 dark:hover:bg-red-900/30 shrink-0">Retry</button>
        </div>
      )}

      {/* Consolidated balances */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs font-black text-slate-400 uppercase tracking-wide mb-1.5">Total Available Balance</p>
          {dataLoading ? (
            <>
              <Skeleton className="h-8 w-28 mb-2" />
              <Skeleton className="h-3 w-4/5" />
            </>
          ) : (
            <>
              {/* Never negative — a debt bigger than what's settled spills into
                  reducing Pending instead (see availableBalance above). */}
              <p className="text-3xl font-black text-slate-900 dark:text-white">${availableBalance.toFixed(2)}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                {membershipDebt > 0
                  ? `Available for payout, after $${membershipDebt.toFixed(2)} outstanding from a Pay Later membership purchase.`
                  : membershipDebt < 0
                    ? `Available for payout, including a $${Math.abs(membershipDebt).toFixed(2)} wallet credit.`
                    : "Available for payout now, net of commission."}
              </p>
            </>
          )}
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs font-black text-slate-400 uppercase tracking-wide mb-1.5">Pending Balance</p>
          {dataLoading ? (
            <>
              <Skeleton className="h-8 w-20 mb-2" />
              <Skeleton className="h-3 w-3/5" />
            </>
          ) : (
            <>
              <p className={`text-3xl font-black ${pendingBalance < 0 ? "text-red-500" : "text-amber-500"}`}>
                {pendingBalance < 0 ? "-" : ""}${Math.abs(pendingBalance).toFixed(2)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                {pendingBalance < 0
                  ? "Outstanding wallet debt exceeds what you've collected so far — this much more revenue is needed before anything becomes available."
                  : "Collected but still clearing before payout."}
              </p>
            </>
          )}
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs font-black text-slate-400 uppercase tracking-wide mb-1.5">Refund Balance</p>
          {dataLoading ? (
            <>
              <Skeleton className="h-8 w-20 mb-2" />
              <Skeleton className="h-3 w-4/5" />
            </>
          ) : (
            <>
              <p className="text-3xl font-black text-[#e22635]">${Math.abs(refundSummary.netPayout).toFixed(2)}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">Total refunded to creators and ticket buyers.</p>
            </>
          )}
        </div>
      </div>


      {/* Wallet History — a live estimate of revenue collected by
          BoxOfficeZone and accruing toward payout eligibility. Not a record
          of money actually transferred; see Payout History below for that. */}
      <div>
        <h2 className="text-lg font-black text-slate-900 dark:text-white">Wallet History</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          What BoxOfficeZone has collected on your behalf and is holding toward your next payout — not yet transferred to your bank/PayPal/UPI.
        </p>
      </div>

      {/* Payout schedule filter */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wide shrink-0 mr-1">Payout Filters</p>
          {payoutOptions.map(opt => (
            <button
              key={opt.key}
              onClick={() => { setPayoutOption(opt.key); setHistPage(1); setExpandedId(null); }}
              title={opt.desc}
              className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all whitespace-nowrap ${payoutOption === opt.key ? "border-primary bg-primary/5 text-accent" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/40"}`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          {payoutOptions.find(o => o.key === payoutOption)?.desc}
          {" · "}Payouts are issued monthly. ${MIN_PAYOUT_THRESHOLD} minimum payout amount applies.
        </p>
      </div>

      {payoutOption === "festival-end" ? (
        <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Festival End Balance Payout</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-md mx-auto">
            Your remaining balance will be paid out in a single payout once submissions close for this festival. Check back after your submission window ends.
          </p>
        </div>
      ) : (
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-6 py-4">
          <h2 className="font-bold text-slate-800 dark:text-white shrink-0">{payoutOptions.find(o => o.key === payoutOption)?.label ?? "All Payouts"}</h2>
          <div className="flex items-center gap-2 flex-1 justify-end">
            <div className="relative">
              <svg className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z" /></svg>
              <input
                value={histSearch}
                onChange={e => { setHistSearch(e.target.value); setHistPage(1); }}
                placeholder="Search payouts…"
                className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 w-44"
              />
            </div>
            <button onClick={() => setShowExport(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all shrink-0">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              Export
            </button>
          </div>
        </div>

        {/* Status & date filters */}
        <div className="flex items-center justify-end gap-2 px-6 py-3 border-b border-slate-100 dark:border-slate-800">
          <DateRangeFilter value={histDateFilter} onChange={v => { setHistDateFilter(v); setHistPage(1); }} years={getAvailableYears(transactions)} />
          <div className="relative shrink-0">
            <select
              value={histStatus}
              onChange={e => { setHistStatus(e.target.value as typeof histStatus); setHistPage(1); }}
              className="appearance-none pl-3 pr-8 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 cursor-pointer hover:border-primary/40 transition-all"
            >
              {(["all", "Received", "Processing"] as const).map(s => (
                <option key={s} value={s}>{s === "all" ? "All Status" : s}</option>
              ))}
            </select>
            <svg className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
          </div>
        </div>

        {/* Mobile cards */}
        <div className="sm:hidden divide-y divide-slate-100 dark:divide-slate-800">
          {dataLoading ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}
            </div>
          ) : pagedHist.length > 0 ? pagedHist.map(p => {
            const isOpen = expandedId === p.key;
            const summary = getPayoutSummary(p.transactions);
            return (
              <div key={p.key} className="px-4 py-4 space-y-2">
                <button
                  onClick={() => setExpandedId(isOpen ? null : p.key)}
                  className="w-full flex items-start justify-between gap-2 text-left"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-800 dark:text-white">{p.label}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{p.transactions.length} transaction{p.transactions.length !== 1 ? "s" : ""}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="text-sm font-black text-slate-800 dark:text-white">{formatCurrency(summary.netPayout)}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${STATUS_COLOR[p.status] ?? ""}`}>{p.status}</span>
                  </div>
                  <svg className={`w-4 h-4 text-slate-400 shrink-0 mt-1 transition-transform ${isOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                </button>

                {isOpen && (
                  <PayoutDetailPanel label={p.label} date={p.date} status={p.status} transactions={p.transactions} />
                )}
              </div>
            );
          }) : (
            <p className="px-4 py-10 text-center text-sm text-slate-400">No payouts found.</p>
          )}
        </div>

        {/* Desktop table */}
        <div className="hidden sm:block overflow-x-auto">
          {/* border-separate/border-spacing-0 (overriding Tailwind's default
              border-collapse: collapse on tables) — with collapsed borders,
              a hovered row's background transition repaints the shared
              border it collapses with its neighbor, which some browsers
              render as the divider line flickering on hover. */}
          <table className="w-full text-sm border-separate border-spacing-0">
            <thead>
              <tr className="text-left text-xs font-bold text-slate-400 uppercase tracking-wide bg-slate-50 dark:bg-slate-800/50">
                <th className="px-6 py-3 w-8"></th>
                <th className="px-6 py-3">Payout Period</th>
                <th className="px-6 py-3">Payout Date</th>
                <th className="px-6 py-3">Transactions</th>
                <th className="px-6 py-3">Net Payout</th>
                <th className="px-6 py-3 pr-10 text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {dataLoading ? (
                Array.from({ length: 3 }).map((_, i) => <SkeletonTableRow key={i} cols={6} />)
              ) : pagedHist.length > 0 ? pagedHist.map(p => {
                const isOpen = expandedId === p.key;
                const summary = getPayoutSummary(p.transactions);
                return (
              <Fragment key={p.key}>
              <tr
                onClick={() => setExpandedId(isOpen ? null : p.key)}
                className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
              >
                  {/* Divider drawn per-cell (not on the <tr>, which the
                      separate border model above ignores) so the hover
                      background transition never repaints a shared border. */}
                  <td className="px-6 py-3.5 border-b border-slate-100 dark:border-slate-800">
                    <svg className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                  </td>
                  <td className="px-6 py-3.5 font-semibold text-slate-700 dark:text-slate-300 border-b border-slate-100 dark:border-slate-800">{p.label}</td>
                  <td className="px-6 py-3.5 text-slate-500 border-b border-slate-100 dark:border-slate-800">{p.date}</td>
                  <td className="px-6 py-3.5 text-slate-600 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">{p.transactions.length} transaction{p.transactions.length !== 1 ? "s" : ""}</td>
                  <td className="px-6 py-3.5 font-bold text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-800">{formatCurrency(summary.netPayout)}</td>
                  <td className="px-6 py-3.5 pr-10 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex justify-center">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${STATUS_COLOR[p.status] ?? ""}`}>{p.status}</span>
                    </div>
                  </td>
                </tr>
                {isOpen && (
                  <tr>
                    <td colSpan={6} className="px-6 pb-4 pt-3 bg-slate-50/60 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800">
                      <PayoutDetailPanel label={p.label} date={p.date} status={p.status} transactions={p.transactions} />
                    </td>
                  </tr>
                )}
              </Fragment>
                );
              }) : (
                <tr><td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-400">No payouts found.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={histPage} perPage={histPerPage} total={filteredHist.length} onPageChange={setHistPage} onPerPageChange={setHistPerPage} label="payouts" />
      </div>
      )}

      {/* Payout History — the real, admin-processed settlement record. This
          is what actually moved to the organizer's bank/PayPal/UPI, distinct
          from the Wallet History estimate above. */}
      <div>
        <h2 className="text-lg font-black text-slate-900 dark:text-white">Payout History</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Real payouts processed by BoxOfficeZone staff — the actual money movement record.
        </p>
      </div>

      {showPayoutExport && (
        <ExportModal
          onClose={() => setShowPayoutExport(false)}
          title="Payout History"
          filenamePrefix="payout-history"
          headers={["Period", "Date", "Amount", "Method", "Status", "Reference"]}
          getRows={(range) => filteredRealPayouts
            .filter(p => (!range.from || p.createdAt.slice(0, 10) >= range.from) && (!range.to || p.createdAt.slice(0, 10) <= range.to))
            .map(p => [payoutTypeLabel(p), p.createdAt.slice(0, 10), `$${Number(p.netAmount).toFixed(2)}`, p.method ? METHOD_LABEL[p.method] : "—", p.status, p.referenceNote ?? ""])}
        />
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-6 py-4 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            {(["all", "monthly", "festival_end", "on_demand"] as const).map((t) => (
              <button
                key={t}
                onClick={() => { setPayoutHistType(t); setPayoutHistPage(1); }}
                className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all whitespace-nowrap ${payoutHistType === t ? "border-primary bg-primary/5 text-accent" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/40"}`}
              >
                {t === "all" ? "All" : t === "monthly" ? "Monthly" : t === "festival_end" ? "Festival End" : "On-Demand"}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 flex-1 justify-end">
            <div className="relative">
              <svg className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z" /></svg>
              <input
                value={payoutHistSearch}
                onChange={e => { setPayoutHistSearch(e.target.value); setPayoutHistPage(1); }}
                placeholder="Search payout history…"
                className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 w-44"
              />
            </div>
            <button onClick={() => setShowPayoutExport(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all shrink-0">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              Export
            </button>
          </div>
        </div>

        {/* Status & date filters */}
        <div className="flex items-center justify-end gap-2 px-6 py-3 border-b border-slate-100 dark:border-slate-800">
          <DateRangeFilter value={payoutHistDateFilter} onChange={v => { setPayoutHistDateFilter(v); setPayoutHistPage(1); }} years={getAvailableYears(realPayouts.map(p => ({ date: p.createdAt.slice(0, 10) })))} />
          <div className="relative shrink-0">
            <select
              value={payoutHistStatus}
              onChange={e => { setPayoutHistStatus(e.target.value as typeof payoutHistStatus); setPayoutHistPage(1); }}
              className="appearance-none pl-3 pr-8 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 cursor-pointer hover:border-primary/40 transition-all"
            >
              {(["all", "Pending", "Approved", "Paid", "Rejected"] as const).map(s => (
                <option key={s} value={s}>{s === "all" ? "All Status" : s}</option>
              ))}
            </select>
            <svg className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs font-bold text-slate-400 uppercase tracking-wide bg-slate-50 dark:bg-slate-800/50">
                <th className="px-6 py-3">Period</th>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Amount</th>
                <th className="px-6 py-3">Method</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Reference</th>
                <th className="px-6 py-3 text-center">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {realPayoutsLoading ? (
                Array.from({ length: 2 }).map((_, i) => <SkeletonTableRow key={i} cols={7} />)
              ) : pagedRealPayouts.length > 0 ? pagedRealPayouts.map((p) => (
                <tr key={p.id}>
                  <td className="px-6 py-3.5 font-semibold text-slate-700 dark:text-slate-300">{payoutTypeLabel(p)}</td>
                  <td className="px-6 py-3.5 text-slate-500">{p.createdAt.slice(0, 10)}</td>
                  <td className="px-6 py-3.5 font-bold text-slate-800 dark:text-white">${Number(p.netAmount).toFixed(2)}</td>
                  <td className="px-6 py-3.5 text-slate-600 dark:text-slate-400">{p.method ? METHOD_LABEL[p.method] : "—"}</td>
                  <td className="px-6 py-3.5">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${PAYOUT_STATUS_COLOR[p.status] ?? ""}`}>{p.status}</span>
                  </td>
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-500 dark:text-slate-400">{p.referenceNote ?? "—"}</td>
                  <td className="px-6 py-3.5 text-center">
                    {p.status === "Paid" && (
                      <button
                        onClick={() => downloadPayoutReceipt(p, user?.name ?? "Festival Organizer", user?.email)}
                        className="text-xs font-semibold text-accent hover:underline"
                      >
                        Download
                      </button>
                    )}
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={7} className="px-6 py-10 text-center text-sm text-slate-400">No payouts found.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={payoutHistPage} perPage={payoutHistPerPage} total={filteredRealPayouts.length} onPageChange={setPayoutHistPage} onPerPageChange={setPayoutHistPerPage} label="payouts" />
      </div>
    </div>
  );
}
