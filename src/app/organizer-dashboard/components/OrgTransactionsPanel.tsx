"use client";

import { useState } from "react";
import {
  ExportModal, Pagination, STATUS_COLOR, DateRangeFilter, DEFAULT_DATE_FILTER, matchesDateFilter,
  useOrganizerTransactions, getAvailableYears, formatDateLabel, type DateFilterValue, type Txn,
} from "./orgTransactionsShared";
import { useUser } from "@/context/UserContext";
import { downloadInvoicePdf } from "@/lib/invoice-pdf";

const REVENUE_TYPES = new Set(["Submission Fees", "Ticket Sales", "Donations"]);

function downloadTxnInvoice(t: Txn, organizerName: string, organizerEmail?: string) {
  const isRevenue = REVENUE_TYPES.has(t.type);
  downloadInvoicePdf({
    invoiceNumber: t.invoiceNumber,
    issuedDate: formatDateLabel(t.date),
    billedTo: isRevenue
      ? { name: t.buyerName ?? t.project, email: t.buyerEmail, phone: t.buyerPhone, address: t.buyerAddress }
      : { name: organizerName, email: organizerEmail },
    billedFrom: isRevenue
      ? { name: organizerName, email: organizerEmail }
      : { name: "BoxOfficeZone" },
    projectTitle: t.project,
    lineItems: t.lineItems && t.lineItems.length > 0 ? t.lineItems : [{ label: t.type, amount: parseFloat(t.amount.replace(/[^0-9.-]/g, "")) || 0 }],
    discount: t.discountCode ? { label: `Discount (${t.discountCode})`, amount: t.discountAmount ?? 0 } : undefined,
    total: parseFloat(t.amount.replace(/[^0-9.-]/g, "")) || 0,
  });
}

export default function OrgTransactionsPanel() {
  const { transactions, loading, loadError, reload } = useOrganizerTransactions();
  const { user } = useUser();
  const [showExport, setShowExport] = useState(false);
  const [txnSearch, setTxnSearch] = useState("");
  const [txnPage, setTxnPage] = useState(1);
  const [txnPerPage, setTxnPerPage] = useState(5);
  const [txnType, setTxnType] = useState<"all" | Txn["type"]>("all");
  const [txnStatus, setTxnStatus] = useState<"all" | "Received" | "Paid" | "Refunded" | "Processing">("all");
  const [txnDateFilter, setTxnDateFilter] = useState<DateFilterValue>(DEFAULT_DATE_FILTER);

  const filteredTxns = transactions.filter(t => {
    const q = txnSearch.toLowerCase();
    const matchSearch = t.project.toLowerCase().includes(q) || t.id.toLowerCase().includes(q) || t.type.toLowerCase().includes(q) || t.festival.toLowerCase().includes(q);
    const matchType = txnType === "all" || t.type === txnType;
    const matchStatus = txnStatus === "all" || t.status === txnStatus;
    const matchDate = matchesDateFilter(t.date, txnDateFilter);
    return matchSearch && matchType && matchStatus && matchDate;
  });
  const pagedTxns = filteredTxns.slice((txnPage - 1) * txnPerPage, txnPage * txnPerPage);

  return (
    <div className="space-y-6">
      {showExport && (
        <ExportModal
          onClose={() => setShowExport(false)}
          title="Transactions"
          filenamePrefix="transactions"
          headers={["Transaction ID", "Date", "Type", "Details", "Festival", "Amount", "Status"]}
          getRows={(range) => filteredTxns
            .filter(t => (!range.from || t.date >= range.from) && (!range.to || t.date <= range.to))
            .map(t => [t.id, t.date, t.type, t.project, t.festival, t.amount, t.status])}
        />
      )}
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Transactions</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Revenue you&apos;ve received (submission fees, ticket sales) alongside money you&apos;ve paid out (memberships and other wallet-billed charges).</p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-6 py-4">
          <h2 className="font-bold text-slate-800 dark:text-white shrink-0">All Transactions</h2>
          <div className="flex items-center gap-2 flex-1 justify-end">
            <div className="relative">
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
            {(["all", "Submission Fees", "Ticket Sales", "Donations", "Membership Plans", "Invite Credits", "Service Charges", "Marketing Services", "Design Services", "Awards/Prize Amount"] as const).map(f => (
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
            <DateRangeFilter value={txnDateFilter} onChange={v => { setTxnDateFilter(v); setTxnPage(1); }} years={getAvailableYears(transactions)} />
            <div className="relative shrink-0">
              <select
                value={txnStatus}
                onChange={e => { setTxnStatus(e.target.value as typeof txnStatus); setTxnPage(1); }}
                className="appearance-none pl-3 pr-8 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 cursor-pointer hover:border-primary/40 transition-all"
              >
                {(["all", "Received", "Paid", "Processing", "Refunded"] as const).map(f => (
                  <option key={f} value={f}>{f === "all" ? "All Status" : f}</option>
                ))}
              </select>
              <svg className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
            </div>
          </div>
        </div>

        {loading ? (
          <p className="px-4 py-10 text-center text-sm text-slate-400">Loading transactions…</p>
        ) : loadError ? (
          <div role="alert" className="px-4 py-10 text-center space-y-3">
            <p className="text-sm font-semibold text-red-700 dark:text-red-300">{loadError}</p>
            <button type="button" onClick={reload} className="px-4 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800">Retry</button>
          </div>
        ) : (
        <>
        {/* Mobile cards */}
        <div className="sm:hidden divide-y divide-slate-100 dark:divide-slate-800">
          {pagedTxns.length > 0 ? pagedTxns.map(t => (
            <div key={t.id} className="px-4 py-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-slate-800 dark:text-white">{t.project}</p>
                  <p className="text-[11px] font-mono text-accent mt-0.5">{t.id}</p>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold shrink-0 ${STATUS_COLOR[t.status] ?? ""}`}>{t.status}</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span>{t.date}</span>
                  <span className="font-semibold text-slate-600 dark:text-slate-300">{t.type}</span>
                </div>
                <div className="text-right">
                  <span className="text-sm font-black text-slate-800 dark:text-white">{t.amount}</span>
                  {t.netAmount != null && (t.platformFee ?? 0) > 0 && (
                    <span className="block text-[11px] font-medium text-slate-400">
                      BoxOfficeZone {t.platformFeePct ?? ""}% −${(t.platformFee ?? 0).toFixed(2)} · net ${t.netAmount.toFixed(2)}
                    </span>
                  )}
                </div>
              </div>
              <p className="text-[11px] text-slate-400">{t.festival}</p>
              <button onClick={() => downloadTxnInvoice(t, user?.name ?? "Festival Organizer", user?.email)} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:border-primary/50 hover:text-accent hover:bg-primary/5 transition-all">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                Download Invoice
              </button>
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
                <th className="px-6 py-3">Festival</th>
                <th className="px-6 py-3">Amount</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {pagedTxns.length > 0 ? pagedTxns.map(t => (
                <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="px-6 py-3.5 font-mono text-xs text-accent">{t.id}</td>
                  <td className="px-6 py-3.5 text-slate-500">{t.date}</td>
                  <td className="px-6 py-3.5 font-semibold text-slate-700 dark:text-slate-300">{t.type}</td>
                  <td className="px-6 py-3.5 text-slate-600 dark:text-slate-400">{t.project}</td>
                  <td className="px-6 py-3.5 text-slate-600 dark:text-slate-400">{t.festival}</td>
                  <td className="px-6 py-3.5 font-bold text-slate-800 dark:text-white">
                    {t.amount}
                    {t.netAmount != null && (t.platformFee ?? 0) > 0 && (
                      <span className="block text-[11px] font-medium text-slate-400">
                        BoxOfficeZone {t.platformFeePct ?? ""}% −${(t.platformFee ?? 0).toFixed(2)} · net ${t.netAmount.toFixed(2)}
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-3.5">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${STATUS_COLOR[t.status] ?? ""}`}>{t.status}</span>
                  </td>
                  <td className="px-6 py-3.5">
                    <button onClick={() => downloadTxnInvoice(t, user?.name ?? "Festival Organizer", user?.email)} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:border-primary/50 hover:text-accent hover:bg-primary/5 transition-all">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                      Download
                    </button>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={8} className="px-6 py-10 text-center text-sm text-slate-400">No transactions match your search.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={txnPage} perPage={txnPerPage} total={filteredTxns.length} onPageChange={setTxnPage} onPerPageChange={setTxnPerPage} label="transactions" />
        <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800">
          <p className="text-xs text-slate-400">Auto-generated invoice available for each transaction.</p>
        </div>
        </>
        )}
      </div>
    </div>
  );
}
