"use client";

import { useEffect, useState } from "react";
import { ExportModal, Pagination, STATUS_COLOR, DateRangeFilter, DEFAULT_DATE_FILTER, matchesDateFilter, type DateFilterValue } from "./transactionsShared";
import type { NavSection } from "./types";

type Txn = {
  id: string;
  date: string;
  type: "Submissions" | "Tickets" | "Membership Plans";
  details: string;
  festival: string;
  amount: number;
  status: "Paid" | "Refunded";
  downloadUrl: string;
};

export default function TransactionsPanel({ onNavigate }: { onNavigate?: (section: NavSection) => void } = {}) {
  const [transactions, setTransactions] = useState<Txn[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const load = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/creator/transactions")
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !Array.isArray(json?.data)) {
          setTransactions([]);
          setLoadError(json?.error?.message ?? "Could not load transactions.");
          return;
        }
        setTransactions(json.data);
      })
      .catch(() => {
        setTransactions([]);
        setLoadError("Could not load transactions.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, []);

  const [showExport, setShowExport] = useState(false);
  const [txnSearch, setTxnSearch] = useState("");
  const [txnPage, setTxnPage] = useState(1);
  const [txnPerPage, setTxnPerPage] = useState(5);
  const [txnType, setTxnType] = useState<"all" | "Submissions" | "Tickets" | "Marketing Services" | "Design Services" | "Membership Plans">("all");
  const [txnStatus, setTxnStatus] = useState<"all" | "Paid" | "Refunded" | "Processing">("all");
  const [txnDateFilter, setTxnDateFilter] = useState<DateFilterValue>(DEFAULT_DATE_FILTER);
  const [gstTarget, setGstTarget] = useState<Txn | null>(null);
  const [gstBuyerName, setGstBuyerName] = useState("");
  const [gstTaxId, setGstTaxId] = useState("");
  const [gstAddress, setGstAddress] = useState("");
  const [gstState, setGstState] = useState("");
  const [gstCountry, setGstCountry] = useState("India");
  const [gstBusy, setGstBusy] = useState(false);
  const [gstMsg, setGstMsg] = useState("");

  const filteredTxns = transactions.filter(t => {
    const q = txnSearch.toLowerCase();
    const matchSearch = t.details.toLowerCase().includes(q) || t.id.toLowerCase().includes(q) || t.type.toLowerCase().includes(q);
    const matchType = txnType === "all" || t.type === txnType;
    const matchStatus = txnStatus === "all" || t.status === txnStatus;
    const matchDate = matchesDateFilter(t.date, txnDateFilter);
    return matchSearch && matchType && matchStatus && matchDate;
  });
  const pagedTxns = filteredTxns.slice((txnPage - 1) * txnPerPage, txnPage * txnPerPage);

  const money = (n: number) => `$${n.toFixed(2)}`;
  const paidTotal = transactions.filter((t) => t.status === "Paid").reduce((s, t) => s + t.amount, 0);
  const refundedTotal = transactions.filter((t) => t.status === "Refunded").reduce((s, t) => s + t.amount, 0);
  const netTotal = Math.max(0, paidTotal - refundedTotal);

  const DownloadButton = ({ url, className }: { url: string; className: string }) => (
    <a href={url} target="_blank" rel="noopener noreferrer" className={className}>
      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
      Download
    </a>
  );

  return (
    <div className="space-y-6">
      {showExport && (
        <ExportModal
          onClose={() => setShowExport(false)}
          title="Transactions"
          filenamePrefix="transactions"
          headers={["Transaction ID", "Date", "Type", "Details", "Amount", "Status"]}
          getRows={(range) => filteredTxns
            .filter(t => (!range.from || t.date >= range.from) && (!range.to || t.date <= range.to))
            .map(t => [t.id, t.date, t.type, t.details, money(t.amount), t.status])}
        />
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">Finance Overview &amp; Transactions</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Track all payments, refunds, revenues, and downloadable receipts.</p>
        </div>
        {onNavigate && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => onNavigate("payouts")} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:border-primary/50">Revenues &amp; Payouts</button>
            <button type="button" onClick={() => onNavigate("withdraw")} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:border-primary/50">Withdraw</button>
            <button type="button" onClick={() => onNavigate("reports")} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:border-primary/50">Download Reports</button>
          </div>
        )}
      </div>

      {/* Finance Overview Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="glass rounded-xl p-4 border border-slate-200/75 dark:border-white/[0.08]">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">All Transactions</p>
          <p className="mt-1.5 text-2xl font-black text-slate-900 dark:text-white tabular-nums">{transactions.length}</p>
        </div>
        <div className="glass rounded-xl p-4 border border-slate-200/75 dark:border-white/[0.08]">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Total Paid</p>
          <p className="mt-1.5 text-2xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">{money(paidTotal)}</p>
        </div>
        <div className="glass rounded-xl p-4 border border-slate-200/75 dark:border-white/[0.08]">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Refunds</p>
          <p className="mt-1.5 text-2xl font-black text-amber-600 dark:text-amber-400 tabular-nums">{money(refundedTotal)}</p>
        </div>
        <div className="glass rounded-xl p-4 border border-slate-200/75 dark:border-white/[0.08]">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Net Total</p>
          <p className="mt-1.5 text-2xl font-black text-violet-600 dark:text-cyan-300 tabular-nums">{money(netTotal)}</p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 py-4">
          <h2 className="font-bold text-slate-800 dark:text-white shrink-0">All Transactions</h2>
          <div className="flex flex-wrap items-center gap-2 sm:flex-1 sm:justify-end">
            <div className="relative min-w-0 flex-1 sm:flex-none">
              <svg className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z" /></svg>
              <input
                value={txnSearch}
                onChange={e => { setTxnSearch(e.target.value); setTxnPage(1); }}
                placeholder="Search transactions…"
                className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 w-48"
              />
            </div>
            <button onClick={() => setShowExport(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all shrink-0">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              Export
            </button>
          </div>
        </div>

        {/* Type & status filters */}
        <div className="flex items-center justify-between gap-3 px-6 py-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
          <div className="flex gap-1.5 flex-wrap">
            {(["all", "Submissions", "Tickets", "Marketing Services", "Design Services", "Membership Plans"] as const).map(f => (
              <button
                key={f}
                onClick={() => { setTxnType(f); setTxnPage(1); }}
                className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${txnType === f ? "bg-primary border-primary text-white" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/40"}`}
              >
                {f === "all" ? "All Types" : f}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <DateRangeFilter value={txnDateFilter} onChange={v => { setTxnDateFilter(v); setTxnPage(1); }} />
            <div className="relative shrink-0">
              <select
                value={txnStatus}
                onChange={e => { setTxnStatus(e.target.value as typeof txnStatus); setTxnPage(1); }}
                className="appearance-none pl-3 pr-8 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 cursor-pointer hover:border-primary/40 transition-all"
              >
                {(["all", "Paid", "Processing", "Refunded"] as const).map(f => (
                  <option key={f} value={f}>{f === "all" ? "All Status" : f}</option>
                ))}
              </select>
              <svg className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="px-6 py-10 text-center text-sm text-slate-400">Loading transactions…</div>
        ) : loadError ? (
          <div className="m-4 p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
            <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
            <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
          </div>
        ) : (
          <>
            {/* Mobile cards */}
            <div className="sm:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {pagedTxns.length > 0 ? pagedTxns.map(t => (
                <div key={t.id} className="px-4 py-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-800 dark:text-white">{t.details}</p>
                      <p className="text-[11px] font-mono text-accent mt-0.5">{t.id}</p>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold shrink-0 ${STATUS_COLOR[t.status] ?? ""}`}>{t.status}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span>{t.date}</span>
                      <span className="font-semibold text-slate-600 dark:text-slate-300">{t.type}</span>
                    </div>
                    <span className="text-sm font-black text-slate-800 dark:text-white">{money(t.amount)}</span>
                  </div>
                  <DownloadButton url={t.downloadUrl} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:border-primary/50 hover:text-accent hover:bg-primary/5 transition-all" />
                </div>
              )) : (
                <p className="px-4 py-10 text-center text-sm text-slate-400">No transactions match your search.</p>
              )}
            </div>

            {/* Desktop table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs font-bold text-slate-400 uppercase tracking-wide bg-slate-50 dark:bg-slate-800/50">
                    <th className="px-6 py-3 whitespace-nowrap">Transaction ID</th>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Type</th>
                    <th className="px-6 py-3">Details</th>
                    <th className="px-6 py-3">Amount</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 pr-10 text-center">Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {pagedTxns.length > 0 ? pagedTxns.map(t => (
                    <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-6 py-3.5 font-mono text-xs text-accent">{t.id}</td>
                      <td className="px-6 py-3.5 text-slate-500">{t.date}</td>
                      <td className="px-6 py-3.5 font-semibold text-slate-700 dark:text-slate-300">{t.type}</td>
                      <td className="px-6 py-3.5 text-slate-600 dark:text-slate-400">{t.details}</td>
                      <td className="px-6 py-3.5 font-bold text-slate-800 dark:text-white">{money(t.amount)}</td>
                      <td className="px-6 py-3.5">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${STATUS_COLOR[t.status] ?? ""}`}>{t.status}</span>
                      </td>
                      <td className="px-6 py-3.5 pr-10">
                        <div className="flex justify-center gap-1.5">
                          <DownloadButton url={t.downloadUrl} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:border-primary/50 hover:text-accent hover:bg-primary/5 transition-all" />
                          {t.status === "Paid" && (
                            <button
                              type="button"
                              onClick={() => { setGstTarget(t); setGstMsg(""); }}
                              className="px-2.5 py-1.5 rounded-lg border border-violet-300/60 dark:border-violet-500/40 text-xs font-bold text-violet-700 dark:text-violet-300 hover:bg-violet-500/10"
                            >
                              GST Invoice
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={7} className="px-6 py-10 text-center text-sm text-slate-400">No transactions match your search.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}

        <Pagination page={txnPage} perPage={txnPerPage} total={filteredTxns.length} onPageChange={setTxnPage} onPerPageChange={setTxnPerPage} label="transactions" />
        <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800">
          <p className="text-xs text-slate-400">First receipts are non-GST payment receipts. Request a formal GST/VAT invoice on any paid transaction above.</p>
        </div>
      </div>

      {gstTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900 dark:text-white">Request GST / Tax Invoice</h3>
              <button type="button" onClick={() => setGstTarget(null)} className="text-xs font-bold text-slate-400 hover:text-slate-600">Close</button>
            </div>
            <p className="text-xs text-slate-500">Order <span className="font-mono font-bold">{gstTarget.id}</span> · {money(gstTarget.amount)}</p>
            <input placeholder="Legal / Company Name *" value={gstBuyerName} onChange={(e) => setGstBuyerName(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
            <input placeholder="GSTIN / Tax ID (optional)" value={gstTaxId} onChange={(e) => setGstTaxId(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-mono" />
            <textarea placeholder="Billing Address *" rows={2} value={gstAddress} onChange={(e) => setGstAddress(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
            <div className="grid grid-cols-2 gap-2">
              <input placeholder="State" value={gstState} onChange={(e) => setGstState(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
              <input placeholder="Country *" value={gstCountry} onChange={(e) => setGstCountry(e.target.value)} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs" />
            </div>
            {gstMsg && <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{gstMsg}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setGstTarget(null)} className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-bold">Cancel</button>
              <button
                type="button"
                disabled={gstBusy || gstBuyerName.trim().length < 2 || gstAddress.trim().length < 5}
                onClick={async () => {
                  setGstBusy(true);
                  setGstMsg("");
                  try {
                    const sourceType = gstTarget.type === "Tickets" ? "ticket" : gstTarget.type === "Membership Plans" ? "membership" : "submission";
                    const res = await fetch("/api/v1/gst-requests", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        transactionRef: gstTarget.id,
                        sourceType,
                        amount: gstTarget.amount,
                        currency: "USD",
                        buyerLegalName: gstBuyerName,
                        buyerTaxId: gstTaxId,
                        billingAddress: gstAddress,
                        billingState: gstState,
                        billingCountry: gstCountry,
                      }),
                    });
                    const json = await res.json().catch(() => null);
                    setGstMsg(res.ok ? `Requested! Invoice Ref: ${json.data.invoiceNumber}` : json?.error?.message || "Request failed.");
                  } finally {
                    setGstBusy(false);
                  }
                }}
                className="rounded-lg bg-primary px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {gstBusy ? "Submitting…" : "Submit GST Request"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
