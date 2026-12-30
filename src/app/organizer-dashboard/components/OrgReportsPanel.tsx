"use client";

import { useEffect, useState } from "react";
import {
  useOrganizerTransactions, buildPayouts, getPayoutSummary, formatCurrency, parseAmount,
  MIN_PAYOUT_THRESHOLD, ExportModal,
} from "./orgTransactionsShared";
import Skeleton from "./Skeleton";

const REPORT_TYPES = [
  { id: "transactions", label: "All Transactions Report", desc: "Detailed transactions showing fees, refunds, and net payouts." },
  { id: "submissions", label: "All Submissions Report", desc: "List of all project entries, submitter emails, and status records." },
  { id: "tickets", label: "All Tickets Report", desc: "List of tickets sold, attendee details, and seating counts." },
  { id: "marketing", label: "All Marketing Services Report", desc: "Marketing service purchases and campaign spend." },
  { id: "design", label: "All Design Services Report", desc: "Design service orders and delivery status." },
  { id: "membership", label: "All Membership Plans Report", desc: "Membership plan purchases, renewals, and cancellations." },
  { id: "payouts", label: "All Payouts Report", desc: "Payout history broken down by period and status." },
  { id: "withdrawn", label: "All Withdrawn Report", desc: "History of balances withdrawn from your account." },
] as const;

type ReportTypeId = (typeof REPORT_TYPES)[number]["id"];

type Season = { id: string; label: string };

type Submission = {
  project: string;
  creator: string;
  email: string;
  totalPaid: number;
  submitted: string;
  submissionStatus: string;
  trackingNumber: string;
};

// The submissions endpoint returns an already-formatted display date (no raw
// ISO field) — parse it back for date-range filtering. Any row that fails to
// parse is treated as always-included rather than silently dropped.
function toISO(dateLike: string): string {
  const d = new Date(dateLike);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
}

export default function OrgReportsPanel() {
  const [reportType, setReportType] = useState<ReportTypeId>(REPORT_TYPES[0].id);
  // Real festival editions this organizer actually has — the current live
  // festival plus every archived past edition — instead of a fixed,
  // fabricated list of season names.
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [season, setSeason] = useState<string>("");
  useEffect(() => {
    Promise.all([
      fetch("/api/v1/organizer/festivals/mine").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/v1/organizer/festivals/archives").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([currentJson, archivesJson]) => {
      const current = currentJson?.data;
      const archives: { id: string; name: string; editionLabel: string | null; festivalStartedAt: string | null }[] = archivesJson?.data ?? [];
      const list: Season[] = [];
      if (current) {
        const year = current.eventStartDate ? new Date(current.eventStartDate).getFullYear() : new Date().getFullYear();
        list.push({ id: "current", label: `${current.name} — ${year} (Current)` });
      }
      for (const a of archives) {
        const year = a.festivalStartedAt ? new Date(a.festivalStartedAt).getFullYear() : null;
        list.push({ id: a.id, label: a.editionLabel || `${a.name}${year ? ` — ${year}` : ""}` });
      }
      setSeasons(list);
      setSeason((prev) => prev || list[0]?.id || "");
    });
  }, []);
  const [showExport, setShowExport] = useState(false);
  const [recentDownloads, setRecentDownloads] = useState<{ filename: string; date: string }[]>([]);

  const { transactions, loadError: txnError, reload: reloadTxns } = useOrganizerTransactions();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [overview, setOverview] = useState<{
    totalSubmissions: number | null;
    grossReceipts: number | null;
    ticketsSold: number | null;
    completedReviewsPct: number | null;
  } | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);

  useEffect(() => {
    fetch("/api/v1/organizer/submissions")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setSubmissions(j?.data ?? []))
      .catch(() => {});

    fetch("/api/v1/organizer/festivals/overview")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const d = j?.data;
        if (!d) return;
        const completed = d.judgeSummary?.completedReviews ?? 0;
        const pending = d.judgeSummary?.pendingReviews ?? 0;
        const total = completed + pending;
        setOverview({
          totalSubmissions: d.overviewStats?.quickStats?.totalSubmissions ?? null,
          grossReceipts: d.financials ? (d.financials.submissionRevenue ?? 0) + (d.financials.ticketRevenue ?? 0) : null,
          ticketsSold: d.overviewStats?.quickStats?.ticketsSold ?? null,
          completedReviewsPct: d.judgeSummary && total > 0 ? Math.round((completed / total) * 100) : null,
        });
      })
      .catch(() => {})
      .finally(() => setLoadingOverview(false));
  }, []);

  const selectedReport = REPORT_TYPES.find((r) => r.id === reportType)!;

  // Maps the selected report type to real data — every category has a real
  // backing source (see docs/plan for the full mapping rationale).
  function buildReportRows(): { headers: string[]; rows: { date: string; cells: string[] }[] } {
    switch (reportType) {
      case "submissions":
        return {
          headers: ["Date", "Project", "Creator", "Email", "Amount Paid", "Status", "Tracking #"],
          rows: submissions.map((s) => ({
            date: toISO(s.submitted),
            cells: [s.submitted, s.project, s.creator, s.email, `$${s.totalPaid.toFixed(2)}`, s.submissionStatus, s.trackingNumber],
          })),
        };
      case "payouts": {
        const { payouts } = buildPayouts(transactions, "monthly", MIN_PAYOUT_THRESHOLD, true);
        return {
          headers: ["Payout Period", "Payout Date", "Transactions", "Net Payout", "Status"],
          rows: payouts.map((p) => ({
            date: p.date,
            cells: [p.label, p.date, String(p.transactions.length), formatCurrency(getPayoutSummary(p.transactions).netPayout), p.status],
          })),
        };
      }
      case "withdrawn":
        return {
          headers: ["Date", "Amount Requested", "Fee", "Net Paid Out", "Status"],
          rows: transactions.filter((t) => t.type === "On-Demand Payout").map((t) => {
            const requested = t.lineItems?.[0]?.amount ?? 0;
            const fee = Math.abs(t.lineItems?.[1]?.amount ?? 0);
            const net = Math.abs(parseAmount(t.amount));
            return { date: t.date, cells: [t.date, `$${requested.toFixed(2)}`, `$${fee.toFixed(2)}`, `$${net.toFixed(2)}`, t.status] };
          }),
        };
      case "transactions":
        return {
          headers: ["Date", "Type", "Project", "Festival", "Amount", "Status", "Invoice #"],
          rows: transactions.map((t) => ({ date: t.date, cells: [t.date, t.type, t.project, t.festival, t.amount, t.status, t.invoiceNumber] })),
        };
      case "tickets":
      case "marketing":
      case "design":
      case "membership": {
        const typeFilter: Record<string, string> = {
          tickets: "Ticket Sales",
          marketing: "Marketing Services",
          design: "Design Services",
          membership: "Membership Plans",
        };
        return {
          headers: ["Date", "Project", "Festival", "Amount", "Status", "Invoice #"],
          rows: transactions.filter((t) => t.type === typeFilter[reportType]).map((t) => ({
            date: t.date,
            cells: [t.date, t.project, t.festival, t.amount, t.status, t.invoiceNumber],
          })),
        };
      }
    }
  }

  const handleDownloaded = (filename: string) => {
    setRecentDownloads((prev) => [{ filename, date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }) }, ...prev].slice(0, 5));
  };

  return (
    <div className="space-y-6">
      {showExport && (() => {
        const { headers, rows } = buildReportRows();
        const filename = `${reportType}-report`;
        return (
          <ExportModal
            onClose={() => setShowExport(false)}
            title={selectedReport.label}
            filenamePrefix={filename}
            headers={headers}
            getRows={(range) => {
              const filtered = rows.filter((r) => (!r.date || !range.from || r.date >= range.from) && (!r.date || !range.to || r.date <= range.to));
              handleDownloaded(`${filename}-${new Date().toISOString().slice(0, 10)}`);
              return filtered.map((r) => r.cells);
            }}
          />
        );
      })()}

      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Reports</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Download detailed reports for submissions, ticket sales, and financial activity.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Report Builder */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-800 dark:text-white">Build Your Report</h2>

          {txnError && (
            <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50/70 dark:bg-red-950/30 px-4 py-3 text-xs text-red-700 dark:text-red-300">
              <span className="font-semibold">{txnError}</span>
              <button type="button" onClick={reloadTxns} className="px-3 py-1 rounded-lg border border-red-200 dark:border-red-800 font-bold hover:bg-red-100/60 dark:hover:bg-red-900/30 shrink-0">Retry</button>
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2 block">Report Category</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {REPORT_TYPES.map(rt => (
                <button
                  key={rt.id}
                  onClick={() => setReportType(rt.id)}
                  className={`py-2.5 px-3 rounded-lg text-xs font-bold border transition-all text-left ${reportType === rt.id ? "bg-primary/10 border-primary text-accent" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/30"}`}
                >
                  {rt.label}
                  <span className="block text-[10px] font-medium text-slate-400 mt-0.5 normal-case">{rt.desc}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2 block">Festival Season</label>
            <select
              value={season}
              onChange={(e) => setSeason(e.target.value)}
              disabled={seasons.length === 0}
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-60"
            >
              {seasons.length === 0
                ? <option value="">No festival yet</option>
                : seasons.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>

          <button
            onClick={() => setShowExport(true)}
            className="w-full py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-white"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            Generate & Download Report
          </button>
        </div>

        {/* Quick Stats */}
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-4">Quick Summary</p>
            {loadingOverview || !overview ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-4 w-12" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {[
                  { label: "Submitted Projects", value: overview.totalSubmissions != null ? String(overview.totalSubmissions) : "—" },
                  { label: "Gross Receipts", value: overview.grossReceipts != null ? `$${overview.grossReceipts.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "—" },
                  { label: "Tickets Sold", value: overview.ticketsSold != null ? String(overview.ticketsSold) : "—" },
                  { label: "Completed Reviews", value: overview.completedReviewsPct != null ? `${overview.completedReviewsPct}%` : "—" },
                ].map(s => (
                  <div key={s.label} className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">{s.label}</span>
                    <span className="text-sm font-bold text-slate-800 dark:text-white">{s.value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-4">Recent Downloads</p>
            {recentDownloads.length > 0 ? (
              <div className="space-y-2 text-xs text-slate-500">
                {recentDownloads.map((d, i) => (
                  <p key={i} className="flex items-center gap-2"><span>📄</span> {d.filename} <span className="text-slate-400">· {d.date}</span></p>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">No reports generated yet this session.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
