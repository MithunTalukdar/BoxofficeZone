"use client";

import { Fragment, useEffect, useState } from "react";
import {
  ExportModal, Pagination, STATUS_COLOR, DateRangeFilter, DEFAULT_DATE_FILTER, matchesDateFilter, type DateFilterValue,
  PayoutDetailPanel, formatCurrency, summarizePayoutRequest, type PayoutRequestRow,
} from "./transactionsShared";
import { useUser } from "@/context/UserContext";
import { downloadInvoicePdf } from "@/lib/invoice-pdf";

type PayoutFrequency = "monthly" | "weekly";

const METHOD_LABEL: Record<string, string> = {
  bank: "Bank Transfer",
  paypal: "PayPal",
  upi: "UPI",
  stripe: "Stripe",
  cashfree: "Cashfree",
  card: "Credit / Debit Card",
};

function downloadPayoutReceipt(row: PayoutRequestRow, creatorName: string, creatorEmail?: string) {
  const summary = summarizePayoutRequest(row);
  downloadInvoicePdf({
    invoiceNumber: row.id.slice(-10).toUpperCase(),
    issuedDate: row.paidAt ?? row.requestedAt,
    billedTo: { name: creatorName, email: creatorEmail },
    billedFrom: { name: "BoxOfficeZone" },
    projectTitle: `Payout — ${row.type === "auto" ? "Monthly Auto Withdraw" : "On-Demand Withdrawal"}`,
    lineItems: Array.from(summary.byFestival.entries()).map(([festival, info]) => ({ label: festival, amount: info.awarded })),
    discount: summary.platformFee > 0 ? { label: `Platform fee (${Math.round(0.1 * 100)}%)`, amount: summary.platformFee } : undefined,
    total: summary.netPayout,
    statusLabel: row.status.toUpperCase(),
    notes: row.method ? `Paid via ${METHOD_LABEL[row.method] ?? row.method}${row.referenceNote ? ` — Ref: ${row.referenceNote}` : ""}.` : undefined,
  });
}

export default function PayoutsPanel() {
  const { user } = useUser();
  const [rows, setRows] = useState<PayoutRequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [showExport, setShowExport] = useState(false);
  const [frequency, setFrequency] = useState<PayoutFrequency>("monthly");
  const [histSearch, setHistSearch] = useState("");
  const [histPage, setHistPage] = useState(1);
  const [histPerPage, setHistPerPage] = useState(5);
  const [histDateFilter, setHistDateFilter] = useState<DateFilterValue>(DEFAULT_DATE_FILTER);
  const [histStatus, setHistStatus] = useState<"all" | "Paid" | "Processing" | "Rejected">("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/creator/payouts")
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !Array.isArray(json?.data)) {
          setRows([]);
          setLoadError(json?.error?.message ?? "Could not load payouts.");
          return;
        }
        setRows(json.data);
      })
      .catch(() => {
        setRows([]);
        setLoadError("Could not load payouts.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, []);

  // "Monthly Total" = the automatic monthly sweep (CreatorPayoutRequest.type
  // "auto"); "On Demand" = self-service withdrawal requests (type
  // "on_demand") — a real split on real data, not a client-side re-bucketing.
  const byFrequency = rows.filter((r) => (frequency === "monthly" ? r.type === "auto" : r.type === "on_demand"));

  const filteredHist = byFrequency.filter(p => {
    const matchesStatus =
      histStatus === "all" ||
      (histStatus === "Processing" ? (p.status === "Processing" || p.status === "Approved") : p.status === histStatus);
    const matchesDate = matchesDateFilter(p.requestedAt, histDateFilter);
    const search = histSearch.trim().toLowerCase();
    const matchesSearch = !search || p.creatorEarnings.some(e => e.festivalName.toLowerCase().includes(search) || e.projectTitle.toLowerCase().includes(search));
    return matchesStatus && matchesDate && matchesSearch;
  });
  const pagedHist = filteredHist.slice((histPage - 1) * histPerPage, histPage * histPerPage);

  const frequencyOptions: { key: PayoutFrequency; label: string; desc: string }[] = [
    { key: "monthly", label: "Monthly Total", desc: "One consolidated payout at the end of each month" },
    { key: "weekly", label: "On Demand (Weekly)", desc: "A payout every week as earnings come in" },
  ];

  return (
    <div className="space-y-6">
      {showExport && (
        <ExportModal
          onClose={() => setShowExport(false)}
          title="Payouts"
          filenamePrefix="payouts"
          headers={["Payout Period", "Payout Date", "Festivals", "Net Payout", "Status"]}
          getRows={(range) => filteredHist
            .filter(p => (!range.from || p.requestedAt.slice(0, 10) >= range.from) && (!range.to || p.requestedAt.slice(0, 10) <= range.to))
            .map(p => {
              const summary = summarizePayoutRequest(p);
              return [
                new Date(p.requestedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
                p.requestedAt.slice(0, 10),
                String(summary.byFestival.size),
                formatCurrency(summary.netPayout),
                p.status,
              ];
            })}
        />
      )}
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Payouts</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          A detailed breakdown of every payout you&apos;ve received, across all your festivals.
        </p>
      </div>

      {/* Payout frequency selector */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 sm:p-5">
        <p className="text-xs font-black text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-3">Payout Frequency</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {frequencyOptions.map(opt => (
            <button
              key={opt.key}
              onClick={() => { setFrequency(opt.key); setHistPage(1); setExpandedId(null); }}
              className={`text-left rounded-xl border-2 px-4 py-3 transition-all ${frequency === opt.key ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700 hover:border-primary/40"}`}
            >
              <p className={`text-sm font-bold ${frequency === opt.key ? "text-accent" : "text-slate-800 dark:text-white"}`}>{opt.label}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{opt.desc}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-6 py-4">
          <h2 className="font-bold text-slate-800 dark:text-white shrink-0">All Payouts</h2>
          <div className="flex flex-wrap items-center gap-2 sm:flex-1 sm:justify-end">
            <div className="relative min-w-0 flex-1 sm:flex-none">
              <svg className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z" /></svg>
              <input
                value={histSearch}
                onChange={e => { setHistSearch(e.target.value); setHistPage(1); }}
                placeholder="Search festivals…"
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
          <DateRangeFilter value={histDateFilter} onChange={v => { setHistDateFilter(v); setHistPage(1); }} />
          <div className="relative shrink-0">
            <select
              value={histStatus}
              onChange={e => { setHistStatus(e.target.value as typeof histStatus); setHistPage(1); }}
              className="appearance-none pl-3 pr-8 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 cursor-pointer hover:border-primary/40 transition-all"
            >
              {(["all", "Paid", "Processing", "Rejected"] as const).map(s => (
                <option key={s} value={s}>{s === "all" ? "All Status" : s}</option>
              ))}
            </select>
            <svg className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
          </div>
        </div>

        {loading ? (
          <div className="px-6 py-10 text-center text-sm text-slate-400">Loading payouts…</div>
        ) : loadError ? (
          <div className="m-4 p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
            <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
            <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
          </div>
        ) : (
        <>
        {/* Mobile cards */}
        <div className="sm:hidden divide-y divide-slate-100 dark:divide-slate-800">
          {pagedHist.length > 0 ? pagedHist.map(p => {
            const isOpen = expandedId === p.id;
            const summary = summarizePayoutRequest(p);
            const festivalCount = summary.byFestival.size;
            const label = new Date(p.requestedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
            return (
              <div key={p.id} className="px-4 py-4 space-y-2">
                <button
                  onClick={() => setExpandedId(isOpen ? null : p.id)}
                  className="w-full flex items-start justify-between gap-2 text-left"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-800 dark:text-white">{label}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{festivalCount} festival{festivalCount !== 1 ? "s" : ""}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className={`text-sm font-black ${summary.netPayout < 0 ? "text-red-500" : "text-slate-800 dark:text-white"}`}>{formatCurrency(summary.netPayout)}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${STATUS_COLOR[p.status] ?? ""}`}>{p.status}</span>
                  </div>
                  <svg className={`w-4 h-4 text-slate-400 shrink-0 mt-1 transition-transform ${isOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                </button>

                {isOpen && <PayoutDetailPanel row={p} />}

                <button
                  onClick={() => downloadPayoutReceipt(p, user?.name ?? "Creator", user?.email)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:border-primary/50 hover:text-accent hover:bg-primary/5 transition-all"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                  Download Receipt
                </button>
              </div>
            );
          }) : (
            <p className="px-4 py-10 text-center text-sm text-slate-400">No payouts found.</p>
          )}
        </div>

        {/* Desktop table */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs font-bold text-slate-400 uppercase tracking-wide bg-slate-50 dark:bg-slate-800/50">
                <th className="px-6 py-3 w-8"></th>
                <th className="px-6 py-3">Payout Period</th>
                <th className="px-6 py-3">Festivals</th>
                <th className="px-6 py-3">Net Payout</th>
                <th className="px-6 py-3 pr-10 text-center">Status</th>
                <th className="px-6 py-3 pr-10 text-center">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {pagedHist.length > 0 ? pagedHist.map(p => {
                const isOpen = expandedId === p.id;
                const summary = summarizePayoutRequest(p);
                const festivalCount = summary.byFestival.size;
                const label = new Date(p.requestedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
                return (
              <Fragment key={p.id}>
              <tr
                onClick={() => setExpandedId(isOpen ? null : p.id)}
                className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
              >
                  <td className="px-6 py-3.5">
                    <svg className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                  </td>
                  <td className="px-6 py-3.5 font-semibold text-slate-700 dark:text-slate-300">{label}</td>
                  <td className="px-6 py-3.5 text-slate-600 dark:text-slate-400">{festivalCount} festival{festivalCount !== 1 ? "s" : ""}</td>
                  <td className={`px-6 py-3.5 font-bold ${summary.netPayout < 0 ? "text-red-500" : "text-slate-800 dark:text-white"}`}>{formatCurrency(summary.netPayout)}</td>
                  <td className="px-6 py-3.5 pr-10">
                    <div className="flex justify-center">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${STATUS_COLOR[p.status] ?? ""}`}>{p.status}</span>
                    </div>
                  </td>
                  <td className="px-6 py-3.5 pr-10">
                    <div className="flex justify-center">
                      <button
                        onClick={(e) => { e.stopPropagation(); downloadPayoutReceipt(p, user?.name ?? "Creator", user?.email); }}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:border-primary/50 hover:text-accent hover:bg-primary/5 transition-all"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                        Download
                      </button>
                    </div>
                  </td>
                </tr>
                {isOpen && (
                  <tr>
                    <td colSpan={6} className="px-6 pb-4 pt-3 bg-slate-50/60 dark:bg-slate-800/30">
                      <PayoutDetailPanel row={p} />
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
        </>
        )}

        <Pagination page={histPage} perPage={histPerPage} total={filteredHist.length} onPageChange={setHistPage} onPerPageChange={setHistPerPage} label="payouts" />
      </div>
    </div>
  );
}
