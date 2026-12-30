"use client";

import { Fragment, useEffect, useState } from "react";
import { STATUS_COLOR, Pagination, AUTO_WITHDRAW_THRESHOLD, formatDateLabel, formatCurrency } from "./transactionsShared";

type Earning = {
  id: string; date: string; project: string; festival: string;
  grossAmount: number; platformFee: number; netAmount: number; currency: string; netAmountUsd: number;
};

type PayoutRequest = {
  id: string;
  type: "on_demand" | "auto";
  amount: number;
  netAmount: number;
  status: "Processing" | "Approved" | "Paid" | "Rejected";
  requestedAt: string;
  rejectedReason: string | null;
};

type HistoryRow = {
  key: string; date: string; label: string; kind: "Prize Award" | "On Demand" | "Auto Withdraw";
  amount: number; status: "Paid" | "Processing" | "Rejected"; earning?: Earning; request?: PayoutRequest;
};

function EarningDetail({ earning }: { earning: Earning }) {
  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 text-xs">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="text-slate-400 mb-0.5">Project</p>
          <p className="font-semibold text-slate-800 dark:text-white">{earning.project}</p>
        </div>
        <div>
          <p className="text-slate-400 mb-0.5">Festival</p>
          <p className="font-semibold text-slate-800 dark:text-white">{earning.festival}</p>
        </div>
      </div>
      <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-slate-500 dark:text-slate-400">Prize Amount</span>
          <span className="font-semibold text-slate-800 dark:text-white">{earning.currency} {earning.grossAmount.toFixed(2)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-500 dark:text-slate-400">Platform Fee</span>
          <span className="font-semibold text-red-500">-{earning.currency} {earning.platformFee.toFixed(2)}</span>
        </div>
        <div className="flex items-center justify-between font-bold border-t border-slate-100 dark:border-slate-800 pt-1.5">
          <span className="text-slate-700 dark:text-slate-200">Credited to Wallet</span>
          <span className="text-emerald-600 dark:text-emerald-400">${earning.netAmountUsd.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}

function RequestDetail({ request }: { request: PayoutRequest }) {
  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 text-xs">
      <div className="flex items-center justify-between">
        <span className="text-slate-500 dark:text-slate-400">Requested</span>
        <span className="font-semibold text-slate-800 dark:text-white">{formatDateLabel(request.requestedAt)}</span>
      </div>
      <div className="flex items-center justify-between font-bold border-t border-slate-100 dark:border-slate-800 pt-1.5">
        <span className="text-slate-700 dark:text-slate-200">{request.status === "Rejected" ? "Requested Amount" : "Payout Amount"}</span>
        <span className={request.status === "Rejected" ? "text-slate-400 line-through" : "text-emerald-600 dark:text-emerald-400"}>${request.netAmount.toFixed(2)}</span>
      </div>
      {request.status === "Rejected" && request.rejectedReason && (
        <p className="text-red-500"><span className="font-bold">Reason: </span>{request.rejectedReason}</p>
      )}
    </div>
  );
}

export default function WithdrawPanel() {
  const [method, setMethod] = useState<"auto" | "on-demand">("auto");
  const [balance, setBalance] = useState(0);
  const [available, setAvailable] = useState(0);
  const [owed, setOwed] = useState(0);
  const [earnings, setEarnings] = useState<Earning[] | null>(null);
  const [payoutRequests, setPayoutRequests] = useState<PayoutRequest[]>([]);
  const [loadError, setLoadError] = useState("");
  const [hasPayoutMethod, setHasPayoutMethod] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [requestedJustNow, setRequestedJustNow] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [histPage, setHistPage] = useState(1);
  const [histPerPage, setHistPerPage] = useState(5);
  const [withdrawAmount, setWithdrawAmount] = useState("");

  const loadWallet = () => {
    setLoadError("");
    fetch("/api/v1/creator/wallet")
      .then((res) => res.json().catch(() => null).then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setEarnings([]);
          setLoadError(json?.error?.message ?? "Could not load wallet balance.");
          return;
        }
        setBalance(Number(json.data.balance ?? 0));
        setAvailable(Number(json.data.available ?? 0));
        setOwed(Number(json.data.owed ?? 0));
        setEarnings(json.data.earnings ?? []);
      })
      .catch(() => {
        setEarnings([]);
        setLoadError("Could not load wallet balance.");
      });
  };
  const loadRequests = () => {
    fetch("/api/v1/creator/on-demand-payout")
      .then((res) => res.json().catch(() => null).then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !Array.isArray(json?.data)) {
          setPayoutRequests([]);
          setLoadError((prev) => prev || json?.error?.message || "Could not load withdrawal requests.");
          return;
        }
        setPayoutRequests(json.data);
      })
      .catch(() => {
        setPayoutRequests([]);
        setLoadError((prev) => prev || "Could not load withdrawal requests.");
      });
  };

  useEffect(() => {
    const t = setTimeout(() => {
      loadWallet();
      loadRequests();
      fetch("/api/v1/creator/payout-settings")
        .then((res) => res.json().catch(() => null).then((json) => ({ ok: res.ok, json })))
        .then(({ ok, json }) => {
          if (!ok || !json?.data) return;
          setMethod(json.data.preference === "on_demand" ? "on-demand" : "auto");
          setHasPayoutMethod(!!json.data.method);
        })
        .catch(() => {});
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const selectMethod = async (next: "auto" | "on-demand") => {
    const prev = method;
    setMethod(next);
    setSubmitError("");
    try {
      const res = await fetch("/api/v1/creator/payout-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preference: next === "auto" ? "auto" : "on_demand" }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setMethod(prev);
        setSubmitError(json?.error?.message ?? "Could not update withdrawal preference.");
      }
    } catch {
      setMethod(prev);
      setSubmitError("Could not update withdrawal preference.");
    }
  };

  const lifetimeEarned = (earnings ?? []).reduce((sum, e) => sum + e.netAmountUsd, 0);

  const history: HistoryRow[] = [
    ...(earnings ?? []).map((e): HistoryRow => ({
      key: `earning-${e.id}`, date: e.date.slice(0, 10), label: `${e.project} — ${e.festival}`,
      kind: "Prize Award", amount: e.netAmountUsd, status: "Paid", earning: e,
    })),
    ...payoutRequests.map((r): HistoryRow => ({
      key: `request-${r.id}`, date: r.requestedAt.slice(0, 10),
      label: `${r.type === "auto" ? "Auto Withdraw" : "On-Demand Request"} — ${formatDateLabel(r.requestedAt)}`,
      kind: r.type === "auto" ? "Auto Withdraw" : "On Demand",
      amount: r.netAmount,
      status: r.status === "Paid" ? "Paid" : r.status === "Rejected" ? "Rejected" : "Processing",
      request: r,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const pagedHistory = history.slice((histPage - 1) * histPerPage, histPage * histPerPage);

  const parsedAmount = withdrawAmount === "" ? available : parseFloat(withdrawAmount);
  const amountValid = Number.isFinite(parsedAmount) && parsedAmount > 0 && parsedAmount <= available;

  const handleRequestWithdrawal = async () => {
    if (!amountValid || submitting) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await fetch("/api/v1/creator/on-demand-payout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: parsedAmount }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSubmitError(json?.error?.message ?? "Something went wrong. Please try again.");
        return;
      }
      setRequestedJustNow(true);
      setWithdrawAmount("");
      setHistPage(1);
      loadWallet();
      loadRequests();
    } catch {
      setSubmitError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Withdraw</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Real money credited from festival prizes and awards — payouts are consolidated across all festivals.
        </p>
      </div>

      {/* Balance cards */}
      {loadError && (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
          <button type="button" onClick={() => { loadWallet(); loadRequests(); }} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs font-black text-slate-400 uppercase tracking-wide mb-1.5">Total Wallet Balance</p>
          <p className={`text-3xl font-black ${owed > 0 ? "text-red-500" : "text-slate-900 dark:text-white"}`}>
            {owed > 0 ? "-" : ""}${(owed > 0 ? owed : balance).toFixed(2)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            {owed > 0
              ? `You owe $${owed.toFixed(2)} from a Pay Later membership purchase. Clear it before your next renewal.`
              : available < balance
                ? `$${available.toFixed(2)} available now — the rest is already tied up in a pending withdrawal.`
                : "Available to withdraw now. Buying a membership with Pay Later will deduct from this balance."}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs font-black text-slate-400 uppercase tracking-wide mb-1.5">Lifetime Earned</p>
          <p className="text-3xl font-black text-emerald-500">${lifetimeEarned.toFixed(2)}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
            Total prize money credited to your wallet across every festival you&apos;ve won.
          </p>
        </div>
      </div>

      {/* Withdrawal method */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 sm:p-5">
        <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-3">Withdrawal Method</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={() => selectMethod("auto")}
            className={`text-left rounded-xl border-2 px-4 py-3 transition-all ${method === "auto" ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700 hover:border-primary/40"}`}
          >
            <p className={`text-sm font-bold ${method === "auto" ? "text-accent" : "text-slate-800 dark:text-white"}`}>Auto Withdraw</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Min ${AUTO_WITHDRAW_THRESHOLD} — sent automatically each month once your balance meets the requirement</p>
          </button>
          <button
            onClick={() => selectMethod("on-demand")}
            className={`text-left rounded-xl border-2 px-4 py-3 transition-all ${method === "on-demand" ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700 hover:border-primary/40"}`}
          >
            <p className={`text-sm font-bold ${method === "on-demand" ? "text-accent" : "text-slate-800 dark:text-white"}`}>Withdraw On Demand</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Request a withdrawal anytime — your payout will come within 7 days</p>
          </button>
        </div>

        {hasPayoutMethod === false && (
          <div className="mt-4 rounded-lg bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-900/30 px-4 py-3 text-xs text-amber-700 dark:text-amber-400">
            You haven&apos;t set up a payout method yet. Add one in Payment Setup before requesting a withdrawal.
          </div>
        )}

        {method === "auto" && (
          <div className="mt-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
            Auto withdraw is on. Once your wallet balance reaches ${AUTO_WITHDRAW_THRESHOLD}, it will be paid out automatically at the end of the month — no action needed.
          </div>
        )}

        {method === "on-demand" && (
          <div className="mt-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 px-4 py-3 space-y-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {requestedJustNow
                ? "Your withdrawal has been requested. Your payout will come within 7 days."
                : `Enter an amount to withdraw, up to your available balance of $${available.toFixed(2)}. Your payout will come within 7 days.`}
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative w-full sm:w-40">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">$</span>
                <input
                  type="number"
                  min={0}
                  max={available}
                  step="0.01"
                  value={withdrawAmount}
                  onChange={(e) => { setWithdrawAmount(e.target.value); setRequestedJustNow(false); setSubmitError(""); }}
                  placeholder={available.toFixed(2)}
                  disabled={available <= 0}
                  className="w-full pl-6 pr-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-50"
                />
              </div>
              <button
                type="button"
                onClick={() => setWithdrawAmount(available > 0 ? available.toFixed(2) : "")}
                className="text-xs font-bold text-accent hover:underline shrink-0"
              >
                Max
              </button>
              <div className="flex-1" />
              <button
                onClick={handleRequestWithdrawal}
                disabled={!amountValid || submitting || hasPayoutMethod === false}
                className="shrink-0 px-5 py-2.5 rounded-lg text-sm font-bold btn-red text-white shadow-md transition-all disabled:opacity-50"
              >
                {submitting ? "Requesting…" : `Request Withdrawal ($${(withdrawAmount === "" ? available : parsedAmount || 0).toFixed(2)})`}
              </button>
            </div>
            {submitError && <p className="text-xs font-semibold text-red-500">{submitError}</p>}
            {!submitError && withdrawAmount !== "" && !amountValid && (
              <p className="text-xs font-semibold text-red-500">
                {parsedAmount <= 0 ? "Enter an amount greater than $0." : `Amount can't exceed your available balance of $${available.toFixed(2)}.`}
              </p>
            )}
          </div>
        )}
      </div>

      {/* History */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-6 py-4">
          <h2 className="font-bold text-slate-800 dark:text-white shrink-0">Withdrawal History</h2>
        </div>

        {/* Mobile cards */}
        <div className="sm:hidden divide-y divide-slate-100 dark:divide-slate-800">
          {pagedHistory.length > 0 ? pagedHistory.map(h => {
            const isOpen = expandedId === h.key;
            return (
              <div key={h.key} className="px-4 py-4 space-y-2">
                <button
                  onClick={() => setExpandedId(isOpen ? null : h.key)}
                  className="w-full flex items-start justify-between gap-2 text-left"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-800 dark:text-white">{h.label}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{h.kind}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="text-sm font-black text-slate-800 dark:text-white">{formatCurrency(h.amount)}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${STATUS_COLOR[h.status] ?? ""}`}>{h.status}</span>
                  </div>
                  <svg className={`w-4 h-4 text-slate-400 shrink-0 mt-1 transition-transform ${isOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                </button>
                {isOpen && h.earning && <EarningDetail earning={h.earning} />}
                {isOpen && h.request && <RequestDetail request={h.request} />}
              </div>
            );
          }) : (
            <p className="px-4 py-10 text-center text-sm text-slate-400">No withdrawals yet.</p>
          )}
        </div>

        {/* Desktop table */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs font-bold text-slate-400 uppercase tracking-wide bg-slate-50 dark:bg-slate-800/50">
                <th className="px-6 py-3 w-8"></th>
                <th className="px-6 py-3">Period</th>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Type</th>
                <th className="px-6 py-3">Amount</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {pagedHistory.length > 0 ? pagedHistory.map(h => {
                const isOpen = expandedId === h.key;
                return (
                  <Fragment key={h.key}>
                    <tr
                      onClick={() => setExpandedId(isOpen ? null : h.key)}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                    >
                      <td className="px-6 py-3.5">
                        <svg className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                      </td>
                      <td className="px-6 py-3.5 font-semibold text-slate-700 dark:text-slate-300">{h.label}</td>
                      <td className="px-6 py-3.5 text-slate-500">{h.date}</td>
                      <td className="px-6 py-3.5">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{h.kind}</span>
                      </td>
                      <td className="px-6 py-3.5 font-bold text-slate-800 dark:text-white">{formatCurrency(h.amount)}</td>
                      <td className="px-6 py-3.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${STATUS_COLOR[h.status] ?? ""}`}>{h.status}</span>
                      </td>
                    </tr>
                    {isOpen && (h.earning || h.request) && (
                      <tr>
                        <td colSpan={6} className="px-6 pb-4 pt-3 bg-slate-50/60 dark:bg-slate-800/30">
                          {h.earning ? <EarningDetail earning={h.earning} /> : <RequestDetail request={h.request!} />}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              }) : (
                <tr><td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-400">No withdrawals yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={histPage} perPage={histPerPage} total={history.length} onPageChange={setHistPage} onPerPageChange={setHistPerPage} label="withdrawals" />
      </div>
    </div>
  );
}
