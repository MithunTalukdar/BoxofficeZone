"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import {
  ExportModal, Pagination, STATUS_COLOR, DateRangeFilter, DEFAULT_DATE_FILTER, matchesDateFilter,
  getAvailableYears, formatDateLabel, shiftDate, type DateFilterValue,
} from "./orgTransactionsShared";
import { useUser } from "@/context/UserContext";
import { downloadInvoicePdf } from "@/lib/invoice-pdf";
import Skeleton from "./Skeleton";

type ExpenseStatus = "Paid" | "Processing" | "Failed" | "Refunded";
type Expense = {
  id: string; date: string; type: string; details: string;
  amount: number; grossAmount: number; refundAmount: number;
  status: ExpenseStatus; method: string | null; festival: string | null; invoiceNumber: string;
};

function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const reload = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/organizer/expenses")
      .then(async (r) => {
        const j = await r.json().catch(() => null);
        if (!r.ok) throw new Error(j?.error?.message ?? "Couldn't load payments & expenses.");
        setExpenses(j?.data ?? []);
      })
      .catch((err) => {
        setExpenses([]);
        setLoadError(err instanceof Error && err.message ? err.message : "Couldn't load payments & expenses. Please try again.");
      })
      .finally(() => setLoading(false));
  };
  useEffect(() => {
    const t = setTimeout(reload, 0);
    return () => clearTimeout(t);
  }, []);
  return { expenses, loading, loadError, reload };
}

const money = (n: number) => (n < 0 ? "-" : "") + "$" + Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function downloadExpenseInvoice(e: Expense, organizerName: string, organizerEmail?: string) {
  const noteParts = [
    `Payment reference: ${e.id}`,
    e.method ? `Paid via ${e.method}` : null,
    e.festival ? `Festival: ${e.festival}` : null,
    `Status: ${e.status}`,
  ].filter(Boolean);
  downloadInvoicePdf({
    documentLabel: "PAYMENT INVOICE",
    invoiceNumber: e.invoiceNumber,
    issuedDate: formatDateLabel(e.date),
    billedTo: { name: organizerName, email: organizerEmail },
    billedFrom: { name: "BoxOfficeZone", email: "billing@boxofficezone.com" },
    blockSubtitle: `${e.type} - ${formatDateLabel(e.date)}`,
    projectTitle: e.details,
    statusLabel: e.status,
    totalLabel: "Net Amount Paid",
    lineItems: [
      { label: e.type, amount: e.grossAmount, note: e.method ?? undefined },
    ],
    discount: e.refundAmount > 0 ? { label: "Refunded", amount: e.refundAmount } : undefined,
    total: e.amount,
    notes: noteParts.join("     "),
  });
}

const STATUS_TABS: ("all" | ExpenseStatus)[] = ["all", "Paid", "Processing", "Failed", "Refunded"];

export default function OrgExpensesPanel() {
  const { expenses, loading, loadError, reload } = useExpenses();
  const { user } = useUser();
  const [showExport, setShowExport] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | ExpenseStatus>("all");
  const [typeFilter, setTypeFilter] = useState<"all" | string>("all");
  const [dateFilter, setDateFilter] = useState<DateFilterValue>(DEFAULT_DATE_FILTER);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const types = useMemo(() => Array.from(new Set(expenses.map((e) => e.type))).sort(), [expenses]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((e) => {
      const matchStatus = status === "all" || e.status === status;
      const matchType = typeFilter === "all" || e.type === typeFilter;
      const matchDate = matchesDateFilter(e.date, dateFilter);
      const matchSearch = !q
        || e.id.toLowerCase().includes(q)
        || e.type.toLowerCase().includes(q)
        || e.details.toLowerCase().includes(q)
        || (e.festival ?? "").toLowerCase().includes(q);
      return matchStatus && matchType && matchDate && matchSearch;
    });
  }, [expenses, search, status, typeFilter, dateFilter]);

  const paged = filtered.slice((page - 1) * perPage, page * perPage);

  const totals = useMemo(() => {
    const paid = expenses.filter((e) => e.status === "Paid").reduce((s, e) => s + e.amount, 0);
    const processing = expenses.filter((e) => e.status === "Processing").reduce((s, e) => s + e.amount, 0);
    const refunded = expenses.filter((e) => e.status === "Refunded").reduce((s, e) => s + e.refundAmount, 0);
    const failed = expenses.filter((e) => e.status === "Failed").length;
    return { paid, processing, refunded, failed, count: expenses.length };
  }, [expenses]);

  const statusCount = (s: "all" | ExpenseStatus) => (s === "all" ? expenses.length : expenses.filter((e) => e.status === s).length);
  const toggle = (id: string) => setExpandedId((cur) => (cur === id ? null : id));

  return (
    <div className="space-y-6">
      {showExport && (
        <ExportModal
          onClose={() => setShowExport(false)}
          title="Payments & Expenses"
          filenamePrefix="expenses"
          headers={["Payment ID", "Payment Date", "Payment Type", "Payment Details", "Gross Amount", "Refunded", "Net Payment Amount", "Method", "Status"]}
          getRows={(range) => filtered
            .filter((e) => (!range.from || e.date >= range.from) && (!range.to || e.date <= range.to))
            .map((e) => [e.id, e.date, e.type, e.details, money(e.grossAmount), money(e.refundAmount), money(e.amount), e.method ?? "—", e.status])}
        />
      )}

      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Payments &amp; Expenses</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Every payment you&apos;ve made on the platform — memberships, invite credits, service charges, streaming, marketing bookings, and prize payouts to creators.
        </p>
      </div>

      {loadError && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50/70 dark:bg-red-950/30 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          <span className="font-semibold">{loadError}</span>
          <button type="button" onClick={reload} className="px-3 py-1 rounded-lg border border-red-200 dark:border-red-800 font-bold hover:bg-red-100/60 dark:hover:bg-red-900/30 shrink-0">Retry</button>
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard loading={loading} label="Total Paid" value={money(totals.paid)} accent="text-red-500" icon="wallet" />
        <SummaryCard loading={loading} label="Processing" value={money(totals.processing)} accent="text-blue-500" icon="clock" />
        <SummaryCard loading={loading} label="Refunded Back" value={money(totals.refunded)} accent="text-amber-500" icon="undo" />
        <SummaryCard loading={loading} label="Payments Recorded" value={String(totals.count)} accent="text-slate-900 dark:text-white" icon="doc"
          sub={totals.failed > 0 ? `${totals.failed} failed` : undefined} />
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
        {/* Toolbar */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 flex-wrap">
          <h2 className="font-bold text-slate-800 dark:text-white shrink-0">All Payments</h2>
          <div className="flex items-center gap-2 flex-1 justify-end min-w-[200px]">
            <div className="relative">
              <svg className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z" /></svg>
              <input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search payments…"
                className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 w-48"
              />
            </div>
            <button onClick={() => setShowExport(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all shrink-0">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              Export
            </button>
          </div>
        </div>

        {/* Status pills + type + date */}
        <div className="flex items-center justify-between gap-3 px-6 py-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
          <div className="flex gap-1.5 flex-wrap">
            {STATUS_TABS.map((s) => (
              <button
                key={s}
                onClick={() => { setStatus(s); setPage(1); }}
                className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all inline-flex items-center gap-1.5 ${status === s ? "bg-primary border-primary text-white" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/40"}`}
              >
                {s === "all" ? "All Payments" : s}
                <span className={`text-[10px] rounded-full px-1.5 leading-4 ${status === s ? "bg-white/25" : "bg-slate-100 dark:bg-slate-800"}`}>{statusCount(s)}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="relative">
              <select
                value={typeFilter}
                onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
                className="appearance-none pl-3 pr-8 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 cursor-pointer hover:border-primary/40 transition-all"
              >
                <option value="all">All Types</option>
                {types.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <svg className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
            </div>
            <DateRangeFilter value={dateFilter} onChange={(v) => { setDateFilter(v); setPage(1); }} years={getAvailableYears(expenses)} />
          </div>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 w-full rounded-lg" />)}</div>
        ) : (
          <>
            {/* Mobile */}
            <div className="sm:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {paged.length > 0 ? paged.map((e) => {
                const open = expandedId === e.id;
                return (
                  <div key={e.id} className="px-4 py-4 space-y-2">
                    <button onClick={() => toggle(e.id)} className="w-full flex items-start justify-between gap-2 text-left">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-800 dark:text-white truncate">{e.details}</p>
                        <p className="text-[11px] font-mono text-accent mt-0.5">{e.id}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className="text-sm font-black text-red-500">{money(e.amount)}</span>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${STATUS_COLOR[e.status] ?? ""}`}>{e.status}</span>
                      </div>
                      <svg className={`w-4 h-4 text-slate-400 shrink-0 mt-1 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                    </button>
                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span>{formatDateLabel(e.date)}</span>
                      <span className="font-semibold text-slate-600 dark:text-slate-300">{e.type}</span>
                    </div>
                    {open && <ExpenseDetail e={e} onInvoice={() => downloadExpenseInvoice(e, user?.name ?? "Festival Organizer", user?.email)} />}
                  </div>
                );
              }) : (
                <p className="px-4 py-12 text-center text-sm text-slate-400">No payments match your filters.</p>
              )}
            </div>

            {/* Desktop */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs font-bold text-slate-400 uppercase tracking-wide bg-slate-50 dark:bg-slate-800/50">
                    <th className="px-6 py-3 w-8"></th>
                    <th className="px-6 py-3 whitespace-nowrap">Payment ID</th>
                    <th className="px-6 py-3 whitespace-nowrap">Payment Date</th>
                    <th className="px-6 py-3">Payment Type</th>
                    <th className="px-6 py-3">Payment Details</th>
                    <th className="px-6 py-3 whitespace-nowrap text-right">Net Payment Amount</th>
                    <th className="px-6 py-3 text-center">Status</th>
                    <th className="px-6 py-3 text-center">Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {paged.length > 0 ? paged.map((e) => {
                    const open = expandedId === e.id;
                    return (
                      <Fragment key={e.id}>
                        <tr onClick={() => toggle(e.id)} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer">
                          <td className="px-6 py-3.5">
                            <svg className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                          </td>
                          <td className="px-6 py-3.5 font-mono text-xs text-accent whitespace-nowrap">{e.id}</td>
                          <td className="px-6 py-3.5 text-slate-500 whitespace-nowrap">{formatDateLabel(e.date)}</td>
                          <td className="px-6 py-3.5 font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">{e.type}</td>
                          <td className="px-6 py-3.5 text-slate-600 dark:text-slate-400 max-w-[280px]">
                            <span className="block truncate" title={e.details}>{e.details}</span>
                            {e.method && <span className="text-[11px] text-slate-400">{e.method}</span>}
                          </td>
                          <td className="px-6 py-3.5 text-right font-bold text-red-500 tabular-nums whitespace-nowrap">
                            {money(e.amount)}
                            {e.refundAmount > 0 && <span className="block text-[11px] font-medium text-amber-500">−{money(e.refundAmount)} refunded</span>}
                          </td>
                          <td className="px-6 py-3.5 text-center">
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${STATUS_COLOR[e.status] ?? ""}`}>{e.status}</span>
                          </td>
                          <td className="px-6 py-3.5">
                            <div className="flex justify-center">
                              <button onClick={(ev) => { ev.stopPropagation(); downloadExpenseInvoice(e, user?.name ?? "Festival Organizer", user?.email); }} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:border-primary/50 hover:text-accent hover:bg-primary/5 transition-all">
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                                Download
                              </button>
                            </div>
                          </td>
                        </tr>
                        {open && (
                          <tr>
                            <td colSpan={8} className="px-6 pb-4 pt-1 bg-slate-50/60 dark:bg-slate-800/30">
                              <ExpenseDetail e={e} onInvoice={() => downloadExpenseInvoice(e, user?.name ?? "Festival Organizer", user?.email)} />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  }) : (
                    <tr><td colSpan={8} className="px-6 py-12 text-center text-sm text-slate-400">No payments match your filters.</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            <Pagination page={page} perPage={perPage} total={filtered.length} onPageChange={setPage} onPerPageChange={setPerPage} label="payments" />
            <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs text-slate-400">Click any row for the full breakdown. An auto-generated invoice is available for every payment.</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ── expandable detail ── */
function ExpenseDetail({ e, onInvoice }: { e: Expense; onInvoice: () => void }) {
  const steps = e.status === "Refunded"
    ? [
        { label: "Charged", date: shiftDate(e.date, -1), done: true },
        { label: "Settled", date: e.date, done: true },
        { label: "Refunded", date: shiftDate(e.date, 2), done: true },
      ]
    : e.status === "Failed"
      ? [
          { label: "Initiated", date: shiftDate(e.date, 0), done: true },
          { label: "Failed", date: e.date, done: true },
        ]
      : [
          { label: "Initiated", date: shiftDate(e.date, -1), done: true },
          { label: "Processing", date: e.date, done: true },
          { label: "Settled", date: e.date, done: e.status === "Paid" },
        ];

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Payment Details — {e.id}</p>
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${STATUS_COLOR[e.status] ?? ""}`}>{e.status}</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
        <Field label="Payment Date" value={formatDateLabel(e.date)} />
        <Field label="Payment Type" value={e.type} />
        <Field label="Method" value={e.method ?? "—"} />
        <Field label="Festival" value={e.festival ?? "—"} />
      </div>

      <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500 dark:text-slate-400">Gross Amount</span>
          <span className="font-bold text-slate-700 dark:text-slate-200 tabular-nums">{money(e.grossAmount)}</span>
        </div>
        {e.refundAmount > 0 && (
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">Refunded</span>
            <span className="font-bold text-amber-500 tabular-nums">−{money(e.refundAmount)}</span>
          </div>
        )}
        <div className="flex items-center justify-between rounded-lg bg-red-500/5 border border-red-500/15 px-3 py-2 mt-1">
          <span className="text-[11px] font-black uppercase tracking-widest text-red-600/80 dark:text-red-400/80">Net Payment Amount</span>
          <span className="text-base font-black text-red-500 tabular-nums">{money(e.amount)}</span>
        </div>
      </div>

      <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
        <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-4">Payment Timeline</p>
        <div className="flex items-start px-1">
          {steps.map((s, i) => (
            <Fragment key={s.label}>
              <div className="flex flex-col items-center gap-1.5 shrink-0 w-20">
                <div className={`w-3 h-3 rounded-full border-2 shrink-0 ${s.done ? (e.status === "Failed" ? "bg-red-500 border-red-500" : "bg-emerald-500 border-emerald-500") : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600"}`} />
                <p className={`text-[10px] font-bold text-center ${s.done ? "text-slate-700 dark:text-slate-200" : "text-slate-400"}`}>{s.label}</p>
                <p className="text-[9px] text-slate-400 text-center">{formatDateLabel(s.date)}</p>
              </div>
              {i < steps.length - 1 && <div className={`flex-1 h-0.5 mt-[5px] ${steps[i + 1].done ? "bg-emerald-500" : "bg-slate-200 dark:bg-slate-700"}`} />}
            </Fragment>
          ))}
        </div>
      </div>

      <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex justify-end">
        <button onClick={onInvoice} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-bold hover:bg-[#015fa8] transition-all">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
          Download Invoice
        </button>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-slate-400 mb-0.5">{label}</p>
      <p className="font-semibold text-slate-800 dark:text-white break-words">{value}</p>
    </div>
  );
}

function SummaryCard({ label, value, accent, icon, sub, loading }: {
  label: string; value: string; accent: string; icon: string; sub?: string; loading: boolean;
}) {
  const paths: Record<string, string> = {
    wallet: "M3 10h18M7 15h1m4 0h6m-9 4h9a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z",
    clock: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
    undo: "M3 10h10a5 5 0 010 10h-3m-7-6l-3 3m0 0l3 3m-3-3h13",
    doc: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
  };
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d={paths[icon] ?? paths.doc} /></svg>
        </span>
        <p className="text-[11px] font-black text-slate-400 uppercase tracking-wide">{label}</p>
      </div>
      {loading ? (
        <Skeleton className="h-7 w-24" />
      ) : (
        <>
          <p className={`text-2xl font-black tabular-nums ${accent}`}>{value}</p>
          {sub && <p className="text-[11px] font-bold text-red-500 mt-1">{sub}</p>}
        </>
      )}
    </div>
  );
}
