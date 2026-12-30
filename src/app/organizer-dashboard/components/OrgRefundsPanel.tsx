"use client";

import { Fragment, useEffect, useState } from "react";
import {
  ExportModal, Pagination, STATUS_COLOR, DateRangeFilter, DEFAULT_DATE_FILTER, matchesDateFilter,
  getAvailableYears, formatDateLabel, type DateFilterValue,
} from "./orgTransactionsShared";
import { useUser } from "@/context/UserContext";
import { downloadInvoicePdf } from "@/lib/invoice-pdf";

type Approval = "Pending" | "Approved" | "Not Approved";
type RefundStatus = "Processing" | "Refunded" | "Failed";

type Refund = {
  id: string;
  date: string;
  refundType: "Ticket Refunds" | "Submission Refunds";
  details: string;
  amount: string;
  status: RefundStatus;
  approval: Approval;
  invoiceNumber: string;
  refundedTo: string | null;
  refundedToEmail: string | null;
  method: string | null;
  requestedOn: string | null;
  processedOn: string | null;
  party: { name: string; email?: string };
};

const REFUND_TYPES = ["Ticket Refunds", "Submission Refunds"] as const;
const REFUND_STATUSES: RefundStatus[] = ["Processing", "Refunded", "Failed"];

const APPROVAL_STYLE: Record<Approval, string> = {
  Approved: "bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400",
  "Not Approved": "bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400",
  Pending: "bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400",
};

function useOrganizerRefunds() {
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const reload = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/organizer/refunds")
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error?.message ?? "Couldn't load refunds.");
        setRefunds(json?.data ?? []);
      })
      .catch((err) => {
        setRefunds([]);
        setLoadError(err instanceof Error && err.message ? err.message : "Couldn't load refunds. Please try again.");
      })
      .finally(() => setLoading(false));
  };
  useEffect(() => {
    const t = setTimeout(reload, 0);
    return () => clearTimeout(t);
  }, []);
  return { refunds, loading, loadError, reload };
}

function downloadRefundInvoice(r: Refund, organizerName: string, organizerEmail?: string) {
  const amount = parseFloat(r.amount.replace(/[^0-9.-]/g, "")) || 0;
  downloadInvoicePdf({
    invoiceNumber: r.invoiceNumber,
    issuedDate: formatDateLabel(r.date),
    billedTo: { name: r.party.name, email: r.party.email },
    billedFrom: { name: organizerName, email: organizerEmail },
    projectTitle: `${r.refundType} — ${r.refundedTo ?? r.party.name}`,
    lineItems: [{ label: `Refund — ${r.refundType}`, amount: -amount }],
    total: -amount,
  });
}

function dash(v: string | null) {
  return v ? formatDateLabel(v) : "—";
}

/* ── Expanded detail row ──────────────────────────────── */
function RefundDetail({ r, onDownload }: { r: Refund; onDownload: () => void }) {
  const fields: { label: string; value: string }[] = [
    { label: "Refund ID", value: r.id },
    { label: "Refunded To", value: r.refundedTo ?? "—" },
    ...(r.refundedToEmail ? [{ label: "Email", value: r.refundedToEmail }] : []),
    { label: "Refund Method", value: r.method ?? "—" },
    { label: "Request Filed", value: dash(r.requestedOn) },
    { label: "Refund Processed", value: dash(r.processedOn) },
    { label: "Net Refund Amount", value: r.amount },
  ];
  return (
    <div className="bg-slate-50/70 dark:bg-slate-800/30 px-4 sm:px-8 py-4 space-y-3">
      <div>
        <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Refund Details</p>
        <p className="text-sm text-slate-700 dark:text-slate-200">{r.details || "—"}</p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-3 pt-1">
        {fields.map((f) => (
          <div key={f.label}>
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 mb-0.5">{f.label}</p>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 break-words">{f.value}</p>
          </div>
        ))}
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 mb-0.5">Refund Request</p>
          <span className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-bold ${APPROVAL_STYLE[r.approval]}`}>{r.approval}</span>
        </div>
      </div>
      <button onClick={onDownload} className="mt-1 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:border-primary/50 hover:text-accent hover:bg-primary/5 transition-all">
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
        Download Invoice
      </button>
    </div>
  );
}

export default function OrgRefundsPanel() {
  const { refunds, loading, loadError, reload } = useOrganizerRefunds();
  const { user } = useUser();
  const [showExport, setShowExport] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(5);
  const [typeFilter, setTypeFilter] = useState<"all" | Refund["refundType"]>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | RefundStatus>("all");
  const [dateFilter, setDateFilter] = useState<DateFilterValue>(DEFAULT_DATE_FILTER);
  const [expanded, setExpanded] = useState<string | null>(null);

  const toggle = (id: string) => setExpanded((cur) => (cur === id ? null : id));

  const filtered = refunds.filter((r) => {
    const q = search.toLowerCase();
    const matchSearch = r.id.toLowerCase().includes(q) || r.refundType.toLowerCase().includes(q) ||
      r.details.toLowerCase().includes(q) || (r.refundedTo ?? "").toLowerCase().includes(q);
    const matchType = typeFilter === "all" || r.refundType === typeFilter;
    const matchStatus = statusFilter === "all" || r.status === statusFilter;
    const matchDate = matchesDateFilter(r.date, dateFilter);
    return matchSearch && matchType && matchStatus && matchDate;
  });
  const paged = filtered.slice((page - 1) * perPage, page * perPage);

  const td = "px-4 py-3 whitespace-nowrap";
  const downloadFor = (r: Refund) => downloadRefundInvoice(r, user?.name ?? "Festival Organizer", user?.email);

  return (
    <div className="space-y-6">
      {showExport && (
        <ExportModal
          onClose={() => setShowExport(false)}
          title="Refunds"
          filenamePrefix="refunds"
          headers={["Refund ID", "Refund Date", "Refund Type", "Refund Details", "Net Refund Amount", "Status", "Refund Request"]}
          getRows={(range) => filtered
            .filter((r) => (!range.from || r.date >= range.from) && (!range.to || r.date <= range.to))
            .map((r) => [r.id, r.date, r.refundType, r.details || "—", r.amount, r.status, r.approval])}
        />
      )}

      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Refunds</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Refunds issued from your festival to ticket buyers and submitters — a cancellation request is approved here, then the refund is initiated and logged below.</p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
        {/* Title + search */}
        <div className="flex items-center justify-between gap-3 px-6 py-4">
          <h2 className="font-bold text-slate-800 dark:text-white shrink-0">All Refunds</h2>
          <div className="relative">
            <svg className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11A6 6 0 105 11a6 6 0 0012 0z" /></svg>
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search refunds…"
              className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 w-44 sm:w-56"
            />
          </div>
        </div>

        {/* Filters + export */}
        <div className="flex items-center justify-between gap-3 px-6 py-3 border-b border-slate-100 dark:border-slate-800 flex-wrap">
          <div className="flex gap-1.5 flex-wrap">
            {(["all", ...REFUND_TYPES] as const).map((f) => (
              <button
                key={f}
                onClick={() => { setTypeFilter(f); setPage(1); }}
                className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${typeFilter === f ? "bg-primary border-primary text-white" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/40"}`}
              >
                {f === "all" ? "All Types" : f}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <DateRangeFilter value={dateFilter} onChange={(v) => { setDateFilter(v); setPage(1); }} years={getAvailableYears(refunds)} />
            <div className="relative shrink-0">
              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value as typeof statusFilter); setPage(1); }}
                className="appearance-none pl-3 pr-8 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-600 dark:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/30 cursor-pointer hover:border-primary/40 transition-all"
              >
                {(["all", ...REFUND_STATUSES] as const).map((f) => (
                  <option key={f} value={f}>{f === "all" ? "All Status" : f}</option>
                ))}
              </select>
              <svg className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
            </div>
            <span className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1 hidden sm:block" />
            <button onClick={() => setShowExport(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-all shrink-0">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              Export
            </button>
          </div>
        </div>

        {loading ? (
          <p className="px-4 py-10 text-center text-sm text-slate-400">Loading refunds…</p>
        ) : loadError ? (
          <div role="alert" className="px-4 py-10 text-center space-y-3">
            <p className="text-sm font-semibold text-red-700 dark:text-red-300">{loadError}</p>
            <button type="button" onClick={reload} className="px-4 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800">Retry</button>
          </div>
        ) : (
        <>
        {/* Mobile cards */}
        <div className="sm:hidden divide-y divide-slate-100 dark:divide-slate-800">
          {paged.length > 0 ? paged.map((r) => {
            const open = expanded === r.id;
            return (
              <div key={r.id}>
                <button onClick={() => toggle(r.id)} className="w-full text-left px-4 py-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-800 dark:text-white">{r.refundType}</p>
                      <p className="text-[11px] font-mono text-accent mt-0.5">{r.id}</p>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold shrink-0 ${STATUS_COLOR[r.status] ?? ""}`}>{r.status}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">{r.date}</span>
                    <span className="text-sm font-black text-slate-800 dark:text-white">{r.amount}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                    Refund request: <span className={`px-2 py-0.5 rounded-full font-bold ${APPROVAL_STYLE[r.approval]}`}>{r.approval}</span>
                    <svg className={`w-3.5 h-3.5 ml-auto text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                  </div>
                </button>
                {open && <RefundDetail r={r} onDownload={() => downloadFor(r)} />}
              </div>
            );
          }) : (
            <p className="px-4 py-10 text-center text-sm text-slate-400">No refunds match your search.</p>
          )}
        </div>

        {/* Desktop table */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs font-bold text-slate-400 uppercase tracking-wide bg-slate-50 dark:bg-slate-800/50">
                <th className="px-4 py-3 w-8" />
                <th className="px-4 py-3 whitespace-nowrap">Refund ID</th>
                <th className="px-4 py-3 whitespace-nowrap">Refund Date</th>
                <th className="px-4 py-3 whitespace-nowrap">Refund Type</th>
                <th className="px-4 py-3">Refund Details</th>
                <th className="px-4 py-3 whitespace-nowrap text-right">Net Refund Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3 whitespace-nowrap">Refund Request</th>
              </tr>
            </thead>
            <tbody>
              {paged.length > 0 ? paged.map((r) => {
                const open = expanded === r.id;
                return (
                  <Fragment key={r.id}>
                    <tr onClick={() => toggle(r.id)} className={`cursor-pointer border-t border-slate-100 dark:border-slate-800 first:border-t-0 ${open ? "bg-slate-50 dark:bg-slate-800/40" : "hover:bg-slate-50 dark:hover:bg-slate-800/40"}`}>
                      <td className="px-4 py-3">
                        <svg className={`w-4 h-4 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                      </td>
                      <td className={`${td} font-mono text-xs text-accent`}>{r.id}</td>
                      <td className={`${td} text-slate-500`}>{r.date}</td>
                      <td className={`${td} font-semibold text-slate-700 dark:text-slate-300`}>{r.refundType}</td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400 max-w-[260px] truncate" title={r.details}>{r.details || "—"}</td>
                      <td className={`${td} font-bold text-slate-800 dark:text-white text-right`}>{r.amount}</td>
                      <td className={td}>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${STATUS_COLOR[r.status] ?? ""}`}>{r.status}</span>
                      </td>
                      <td className={td}>
                        <button onClick={(e) => { e.stopPropagation(); downloadFor(r); }} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:border-primary/50 hover:text-accent hover:bg-primary/5 transition-all">
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                          Download
                        </button>
                      </td>
                      <td className={td}>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${APPROVAL_STYLE[r.approval]}`}>{r.approval}</span>
                      </td>
                    </tr>
                    {open && (
                      <tr className="border-0">
                        <td colSpan={9} className="p-0">
                          <RefundDetail r={r} onDownload={() => downloadFor(r)} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              }) : (
                <tr><td colSpan={9} className="px-4 py-10 text-center text-sm text-slate-400">No refunds match your search.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination page={page} perPage={perPage} total={filtered.length} onPageChange={setPage} onPerPageChange={setPerPage} label="refunds" />
        <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800">
          <p className="text-xs text-slate-400">Click a row to see the full refund details. Ticket refunds appear once a cancellation request is approved.</p>
        </div>
        </>
        )}
      </div>
    </div>
  );
}
