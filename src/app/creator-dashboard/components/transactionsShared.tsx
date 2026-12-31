"use client";

import { Fragment, useState } from "react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { csvFormulaSafe } from "@/lib/csv";
import { exportTabularXlsx } from "@/lib/xlsx-export";
import { loadBrandLogo } from "@/lib/pdf-brand";
import { renderExecutiveReportPdf } from "@/lib/pdf-invoice-theme";

type ExportFormat = "csv" | "excel" | "pdf";

type RangePreset = "all" | "7d" | "1m" | "6m" | "custom";

function toISODate(d: Date) {
  return d.toISOString().split("T")[0];
}

// ISO (YYYY-MM-DD) ↔ display (DD-MM-YYYY)
function isoToDisplay(iso: string) {
  if (!iso) return "";
  const [y, m, day] = iso.split("-");
  return `${day}-${m}-${y}`;
}

function displayToISO(display: string) {
  const match = display.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (!match) return "";
  return `${match[3]}-${match[2]}-${match[1]}`;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function csvEscape(value: string) {
  const safe = csvFormulaSafe(value);
  return /[",\n\r\t]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function exportCsv(headers: string[], rows: string[][], filename: string) {
  const lines = [headers, ...rows].map((line) => line.map((cell) => csvEscape(cell)).join(","));
  triggerDownload(new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" }), `${filename}.csv`);
}

export function exportXls(headers: string[], rows: string[][], filename: string, title?: string) {
  void exportTabularXlsx(title ?? filename.replace(/[-_]+/g, " "), headers, rows, filename, {
    subtitle: "BoxOfficeZone Creator Export — Separate Category Tabs Included",
  });
}

function computeReportKpis(headers: string[], rows: string[][]) {
  const moneyIdx = headers.findIndex((h) => /\b(net amount|amount paid|amount|total)\b/i.test(h));
  const statusIdx = headers.findIndex((h) => /^status$/i.test(h));
  let sum = 0;
  let paidCount = 0;
  let refundedCount = 0;
  for (const r of rows) {
    if (moneyIdx >= 0) {
      const m = (r[moneyIdx] ?? "").replace(/,/g, "").match(/-?[\d.]+/);
      if (m) sum += Number(m[0]);
    }
    if (statusIdx >= 0) {
      const st = (r[statusIdx] ?? "").toLowerCase();
      if (st.includes("paid") || st.includes("received") || st.includes("confirm")) paidCount++;
      if (st.includes("refund")) refundedCount++;
    }
  }
  const kpis = [{ label: "Total Records", value: String(rows.length) }];
  if (moneyIdx >= 0) kpis.push({ label: `Total (${headers[moneyIdx]})`, value: `$${sum.toFixed(2)}` });
  if (statusIdx >= 0) {
    kpis.push({ label: "Paid / Confirmed", value: String(paidCount) });
    kpis.push({ label: "Refunded", value: String(refundedCount) });
  }
  return kpis;
}

export function exportPdf(title: string, headers: string[], rows: string[][], filename: string) {
  void (async () => {
    const logo = await loadBrandLogo();
    const doc = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" });
    renderExecutiveReportPdf(doc, autoTable, {
      logoData: logo,
      title,
      subtitle: "BoxOfficeZone Creator Financial & Activity Statement",
      headers,
      rows,
      kpis: computeReportKpis(headers, rows),
    });
    doc.save(`${filename}.pdf`);
  })();
}

export function ExportModal({
  onClose, title, filenamePrefix, headers, getRows,
}: {
  onClose: () => void;
  title: string;
  filenamePrefix: string;
  headers: string[];
  getRows: (range: { from?: string; to?: string }) => string[][];
}) {
  const [format, setFormat] = useState<ExportFormat>("csv");
  const [preset, setPreset] = useState<RangePreset>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const PRESETS: { key: RangePreset; label: string }[] = [
    { key: "all", label: "All Time" },
    { key: "7d", label: "7 Days" },
    { key: "1m", label: "1 Month" },
    { key: "6m", label: "6 Months" },
    { key: "custom", label: "Custom" },
  ];

  const applyPreset = (key: RangePreset) => {
    setPreset(key);
    const now = new Date();
    if (key === "7d") {
      const start = new Date(now); start.setDate(now.getDate() - 7);
      setFrom(toISODate(start)); setTo(toISODate(now));
    } else if (key === "1m") {
      const start = new Date(now); start.setMonth(now.getMonth() - 1);
      setFrom(toISODate(start)); setTo(toISODate(now));
    } else if (key === "6m") {
      const start = new Date(now); start.setMonth(now.getMonth() - 6);
      setFrom(toISODate(start)); setTo(toISODate(now));
    } else if (key === "all") {
      setFrom(""); setTo("");
    }
  };

  const FORMATS: { key: ExportFormat; label: string; ext: string; icon: React.ReactNode }[] = [
    {
      key: "csv",
      label: "CSV",
      ext: ".csv",
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6M4 7h16M4 7a2 2 0 012-2h12a2 2 0 012 2M4 7l1 12a2 2 0 002 2h10a2 2 0 002-2L20 7" />
        </svg>
      ),
    },
    {
      key: "excel",
      label: "Excel",
      ext: ".xlsx",
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M3 14h18M10 3v18M14 3v18M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z" />
        </svg>
      ),
    },
    {
      key: "pdf",
      label: "PDF",
      ext: ".pdf",
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 13h6M9 17h4" />
        </svg>
      ),
    },
  ];

  const handleExport = () => {
    const rows = getRows({ from: from || undefined, to: to || undefined });
    const filename = `${filenamePrefix}-${toISODate(new Date())}`;
    if (format === "csv") exportCsv(headers, rows, filename);
    else if (format === "excel") exportXls(headers, rows, filename, title);
    else exportPdf(title, headers, rows, filename);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div
        className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-6"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">Export {title}</h2>
            <p className="text-xs text-slate-400 mt-0.5">Choose format and date range</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Format */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Format</p>
          <div className="grid grid-cols-3 gap-3">
            {FORMATS.map(f => (
              <button
                key={f.key}
                onClick={() => setFormat(f.key)}
                className={`flex flex-col items-center gap-2 py-4 rounded-xl border-2 transition-all ${format === f.key ? "border-primary bg-primary/5 text-accent" : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-primary/40"}`}
              >
                {f.icon}
                <span className="text-xs font-bold">{f.label}</span>
                <span className="text-[10px] text-slate-400">{f.ext}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Date range */}
        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Date Range</p>
          {/* Preset chips */}
          <div className="flex gap-2 flex-wrap">
            {PRESETS.map(p => (
              <button
                key={p.key}
                onClick={() => applyPreset(p.key)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${preset === p.key ? "bg-primary border-primary text-white" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/40"}`}
              >
                {p.label}
              </button>
            ))}
          </div>
          {/* Date inputs — shown for presets with a range, always editable */}
          {preset !== "all" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide block mb-1">From</label>
                <input
                  type="text"
                  value={isoToDisplay(from)}
                  onChange={e => {
                    const iso = displayToISO(e.target.value);
                    if (iso) setFrom(iso);
                    setPreset("custom");
                  }}
                  placeholder="DD-MM-YYYY"
                  maxLength={10}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 tabular-nums"
                />
              </div>
              <div>
                <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide block mb-1">To</label>
                <input
                  type="text"
                  value={isoToDisplay(to)}
                  onChange={e => {
                    const iso = displayToISO(e.target.value);
                    if (iso) setTo(iso);
                    setPreset("custom");
                  }}
                  placeholder="DD-MM-YYYY"
                  maxLength={10}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 tabular-nums"
                />
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-1">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">Cancel</button>
          <button onClick={handleExport} className="flex-1 py-2.5 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary/90 transition-all flex items-center justify-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            Export {FORMATS.find(f => f.key === format)?.ext}
          </button>
        </div>
      </div>
    </div>
  );
}

export const STATUS_COLOR: Record<string, string> = {
  Paid: "bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400",
  Refunded: "bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400",
  Processing: "bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400",
  Pending: "bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400",
  Approved: "bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400",
  Rejected: "bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400",
};

// ── Payout helpers shared by Payouts & Withdraw ──

export const PLATFORM_FEE_RATE = 0.1;
export const AUTO_WITHDRAW_THRESHOLD = 50;

export function formatCurrency(amount: number) {
  const abs = Math.abs(amount).toFixed(2);
  return amount < 0 ? `-$${abs}` : `$${abs}`;
}

export function formatDateLabel(dateISO: string) {
  return new Date(dateISO).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// A real submission-fee/prize award always has its platform fee taken out
// at the platform's fixed PLATFORM_FEE_RATE (see awardSubmissionPrize in
// src/lib/server/creator-earnings.ts) — that ratio holds regardless of the
// festival's original currency, so the USD gross/fee behind a USD-converted
// net figure can be derived from it directly without a second currency
// conversion.
export function usdGrossFromNet(netUsd: number) {
  return Math.round((netUsd / (1 - PLATFORM_FEE_RATE)) * 100) / 100;
}

export type PayoutMethod = "bank" | "paypal" | "upi" | "stripe" | "cashfree" | "card" | null;
export type DestinationSnapshot = {
  accountHolder?: string; accountNumber?: string; ifscSwift?: string; bankName?: string;
  paypalEmail?: string; upiId?: string;
  stripeAccountId?: string; stripeEmail?: string;
  cashfreeBeneficiaryId?: string; cashfreeUpi?: string; cashfreeBankAccount?: string; cashfreeEmail?: string;
  cardNetwork?: string; cardLast4?: string; cardAccountHolder?: string;
} | null;

export type CreatorEarningLine = {
  id: string;
  projectTitle: string;
  festivalName: string;
  grossAmount: number;
  platformFee: number;
  netAmount: number;
  currency: string;
  netAmountUsd: number;
  createdAt: string;
};

export type PayoutRequestRow = {
  id: string;
  type: "on_demand" | "auto";
  amount: number;
  feePct: number;
  feeAmount: number;
  netAmount: number;
  method: PayoutMethod;
  destinationSnapshot: DestinationSnapshot;
  status: "Processing" | "Approved" | "Paid" | "Rejected";
  referenceNote: string | null;
  approvedAt: string | null;
  paidAt: string | null;
  rejectedAt: string | null;
  rejectedReason: string | null;
  requestedAt: string;
  creatorEarnings: CreatorEarningLine[];
};

const METHOD_LABEL: Record<string, string> = {
  bank: "Bank Transfer",
  paypal: "PayPal",
  upi: "UPI",
  stripe: "Stripe",
  cashfree: "Cashfree",
  card: "Credit / Debit Card",
};

function destinationLine(method: PayoutMethod, d: DestinationSnapshot): string {
  if (!method || !d) return "No payout method on file";
  if (method === "bank") {
    const last4 = d.accountNumber ? d.accountNumber.slice(-4) : "????";
    return `${d.bankName || "Bank"} •••• ${last4}`;
  }
  if (method === "paypal") return d.paypalEmail || "—";
  if (method === "upi") return d.upiId || "—";
  if (method === "stripe") return d.stripeAccountId || d.stripeEmail || "—";
  if (method === "cashfree") {
    if (d.cashfreeBeneficiaryId) return d.cashfreeBeneficiaryId;
    if (d.cashfreeUpi) return d.cashfreeUpi;
    if (d.cashfreeBankAccount) return `•••• ${d.cashfreeBankAccount.slice(-4)}`;
    return d.cashfreeEmail || "—";
  }
  if (method === "card") return d.cardLast4 ? `${d.cardNetwork || "Card"} •••• ${d.cardLast4}` : "—";
  return "—";
}

export function summarizePayoutRequest(row: PayoutRequestRow) {
  const byFestival = new Map<string, { awarded: number; entries: { reason: string; amount: number }[] }>();
  let grossEarnings = 0;

  for (const e of row.creatorEarnings) {
    const grossUsd = usdGrossFromNet(e.netAmountUsd);
    const entry = byFestival.get(e.festivalName) ?? { awarded: 0, entries: [] };
    entry.entries.push({ reason: `Awarded — "${e.projectTitle}" entry fee`, amount: grossUsd });
    entry.awarded += grossUsd;
    grossEarnings += grossUsd;
    byFestival.set(e.festivalName, entry);
  }

  const platformFee = Math.round(grossEarnings * PLATFORM_FEE_RATE * 100) / 100;
  return { byFestival, grossEarnings, platformFee, netPayout: Number(row.netAmount) };
}

// The detailed payout breakdown block — core details, earnings by festival
// (with reasons), the platform fee, net payout, and a status timeline, all
// built from the real CreatorPayoutRequest row (with its claimed
// CreatorEarning lines) instead of any client-side reconstruction.
export function PayoutDetailPanel({ row }: { row: PayoutRequestRow }) {
  const summary = summarizePayoutRequest(row);
  const festivalEntries = Array.from(summary.byFestival.entries());
  const isPaid = row.status === "Paid";
  const isRejected = row.status === "Rejected";
  const timelineSteps = [
    { label: "Requested", date: row.requestedAt, done: true },
    { label: "Approved", date: row.approvedAt, done: !!row.approvedAt },
    { label: isRejected ? "Rejected" : "Paid", date: isRejected ? row.rejectedAt : row.paidAt, done: isPaid || isRejected },
  ];

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
          Payout Summary — {formatDateLabel(row.requestedAt)}
        </p>
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${STATUS_COLOR[row.status] ?? ""}`}>{row.status}</span>
      </div>

      {/* Core details */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
        <div>
          <p className="text-slate-400 mb-0.5">Requested On</p>
          <p className="font-semibold text-slate-800 dark:text-white">{formatDateLabel(row.requestedAt)}</p>
        </div>
        <div>
          <p className="text-slate-400 mb-0.5">Paid On</p>
          <p className="font-semibold text-slate-800 dark:text-white">{row.paidAt ? formatDateLabel(row.paidAt) : "—"}</p>
        </div>
        <div>
          <p className="text-slate-400 mb-0.5">Payout Method</p>
          <p className="font-semibold text-slate-800 dark:text-white">{row.method ? METHOD_LABEL[row.method] : "—"}</p>
          <p className="text-slate-500 dark:text-slate-400">{destinationLine(row.method, row.destinationSnapshot)}</p>
        </div>
        <div>
          <p className="text-slate-400 mb-0.5">Reference</p>
          <p className="font-mono font-bold text-slate-800 dark:text-white">{row.referenceNote ?? "Pending"}</p>
        </div>
      </div>

      {/* Earnings by festival */}
      {festivalEntries.length > 0 && (
        <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
          <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-2.5">Earnings by Festival</p>
          <div className="space-y-2">
            {festivalEntries.map(([festival, info]) => (
              <div key={festival} className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 px-3 py-2.5 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{festival}</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">+${info.awarded.toFixed(2)}</span>
                </div>
                <div className="space-y-1 border-t border-slate-200 dark:border-slate-700 pt-1.5">
                  {info.entries.map((line, i) => (
                    <div key={i} className="flex items-center justify-between gap-3">
                      <span className="text-slate-500 dark:text-slate-400">{line.reason}</span>
                      <span className="shrink-0 font-semibold text-emerald-600/80 dark:text-emerald-400/80">+${line.amount.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Deductions */}
      <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2">
        <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 p-3 flex items-center justify-between">
          <p className="text-xs text-slate-500 dark:text-slate-400">Platform Fee ({Math.round(PLATFORM_FEE_RATE * 100)}%)</p>
          <p className="text-sm font-bold text-red-500">-${summary.platformFee.toFixed(2)}</p>
        </div>
        {isRejected && row.rejectedReason && (
          <div className="rounded-lg bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 p-3">
            <p className="text-xs text-red-600 dark:text-red-400"><span className="font-bold">Rejected: </span>{row.rejectedReason}</p>
          </div>
        )}
      </div>

      {/* Net payout */}
      <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex items-center justify-between rounded-lg px-4 py-3 bg-emerald-500/5 border border-emerald-500/20">
        <p className="text-xs font-black uppercase tracking-widest text-emerald-600/80 dark:text-emerald-400/80">Net Payout</p>
        <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">{formatCurrency(summary.netPayout)}</p>
      </div>

      {/* Status timeline */}
      {!isRejected && (
        <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
          <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-4">Payout Timeline</p>
          <div className="flex items-start px-1">
            {timelineSteps.map((step, i) => (
              <Fragment key={step.label}>
                <div className="flex flex-col items-center gap-1.5 shrink-0 w-20">
                  <div className={`w-3 h-3 rounded-full border-2 shrink-0 ${step.done ? "bg-emerald-500 border-emerald-500" : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600"}`} />
                  <p className={`text-[10px] font-bold text-center whitespace-nowrap ${step.done ? "text-slate-700 dark:text-slate-200" : "text-slate-400"}`}>{step.label}</p>
                  <p className="text-[9px] text-slate-400 text-center">{step.done && step.date ? formatDateLabel(step.date) : "Pending"}</p>
                </div>
                {i < timelineSteps.length - 1 && (
                  <div className={`flex-1 h-0.5 mt-[5px] ${timelineSteps[i + 1].done ? "bg-emerald-500" : "bg-slate-200 dark:bg-slate-700"}`} />
                )}
              </Fragment>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Date-range filter (Year / Month / Custom) shared by Transactions & Payouts ──

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// Not tied to any dataset — just a reasonable lookback window for the
// dropdown, since a creator's real transaction/payout history can span any
// of these years.
export const AVAILABLE_YEARS = Array.from({ length: 6 }, (_, i) => String(new Date().getFullYear() - i));

export type DateFilterValue = {
  mode: "all" | "year" | "month" | "custom";
  year?: string;
  month?: string;
  from?: string;
  to?: string;
};

export const DEFAULT_DATE_FILTER: DateFilterValue = { mode: "all" };

export function matchesDateFilter(dateISO: string, filter: DateFilterValue): boolean {
  if (filter.mode === "all") return true;
  const iso = dateISO.slice(0, 10);
  const [y, m] = iso.split("-");
  if (filter.mode === "year") return !filter.year || y === filter.year;
  if (filter.mode === "month") return (!filter.year || y === filter.year) && (!filter.month || m === filter.month);
  if (filter.mode === "custom") {
    if (filter.from && iso < filter.from) return false;
    if (filter.to && iso > filter.to) return false;
    return true;
  }
  return true;
}

function dateFilterLabel(filter: DateFilterValue): string {
  if (filter.mode === "year") return filter.year ? `Year ${filter.year}` : "Select Year";
  if (filter.mode === "month") {
    if (filter.year && filter.month) return `${MONTH_NAMES[Number(filter.month) - 1]} ${filter.year}`;
    return "Select Month";
  }
  if (filter.mode === "custom") {
    if (filter.from && filter.to) return `${isoToDisplay(filter.from)} → ${isoToDisplay(filter.to)}`;
    return "Custom Range";
  }
  return "All Time";
}

export function DateRangeFilter({ value, onChange }: { value: DateFilterValue; onChange: (v: DateFilterValue) => void }) {
  const [open, setOpen] = useState(false);

  const MODES: { key: DateFilterValue["mode"]; label: string }[] = [
    { key: "all", label: "All Time" },
    { key: "year", label: "Year" },
    { key: "month", label: "Month" },
    { key: "custom", label: "Custom" },
  ];

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex items-center gap-1.5 pl-3 pr-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all ${open ? "border-primary bg-primary/5 text-accent" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/40"}`}
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
        {dateFilterLabel(value)}
        <svg className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-1.5 w-72 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-lg p-3 z-40">
            <div className="flex gap-1 mb-3">
              {MODES.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => onChange(m.key === "all" ? { mode: "all" } : { mode: m.key })}
                  className={`flex-1 text-[11px] font-bold px-2 py-1.5 rounded-md transition-colors ${value.mode === m.key ? "bg-primary text-white" : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50"}`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {value.mode === "year" && (
              <div className="grid grid-cols-3 gap-1.5">
                {AVAILABLE_YEARS.map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => onChange({ mode: "year", year: y })}
                    className={`text-xs font-bold px-2 py-1.5 rounded-md border transition-colors ${value.year === y ? "bg-primary/10 border-primary text-accent" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/40"}`}
                  >
                    {y}
                  </button>
                ))}
              </div>
            )}

            {value.mode === "month" && (
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={value.month ?? ""}
                  onChange={(e) => onChange({ mode: "month", year: value.year ?? AVAILABLE_YEARS[0], month: e.target.value })}
                  className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1.5 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-primary"
                >
                  <option value="" disabled>Month</option>
                  {MONTH_NAMES.map((name, i) => (
                    <option key={name} value={String(i + 1).padStart(2, "0")}>{name}</option>
                  ))}
                </select>
                <select
                  value={value.year ?? ""}
                  onChange={(e) => onChange({ mode: "month", year: e.target.value, month: value.month })}
                  className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1.5 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-primary"
                >
                  <option value="" disabled>Year</option>
                  {AVAILABLE_YEARS.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            )}

            {value.mode === "custom" && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide block mb-1">From</label>
                  <input
                    type="text"
                    value={isoToDisplay(value.from ?? "")}
                    onChange={(e) => {
                      const iso = displayToISO(e.target.value);
                      if (iso) onChange({ mode: "custom", from: iso, to: value.to });
                    }}
                    placeholder="DD-MM-YYYY"
                    maxLength={10}
                    className="w-full px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-primary tabular-nums"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide block mb-1">To</label>
                  <input
                    type="text"
                    value={isoToDisplay(value.to ?? "")}
                    onChange={(e) => {
                      const iso = displayToISO(e.target.value);
                      if (iso) onChange({ mode: "custom", from: value.from, to: iso });
                    }}
                    placeholder="DD-MM-YYYY"
                    maxLength={10}
                    className="w-full px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-primary tabular-nums"
                  />
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function Pagination({
  page, perPage, total, onPageChange, onPerPageChange, label = "items",
}: {
  page: number; perPage: number; total: number;
  onPageChange: (p: number) => void; onPerPageChange: (n: number) => void;
  label?: string;
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const activePage = Math.min(page, totalPages);
  const start = (activePage - 1) * perPage + 1;
  const end = Math.min(activePage * perPage, total);

  if (total === 0) return null;

  return (
    <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
      {/* Left: count + per-page selector */}
      <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-start">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Showing <span className="font-bold text-slate-800 dark:text-slate-200">{start}</span> to{" "}
          <span className="font-bold text-slate-800 dark:text-slate-200">{end}</span> of{" "}
          <span className="font-bold text-slate-800 dark:text-slate-200">{total}</span> {label}
        </p>

        <div className="relative shrink-0">
          <button
            onClick={() => setDropdownOpen(v => !v)}
            className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/50 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 hover:border-primary/40 transition-colors"
          >
            <span className="text-slate-400 font-medium">Show:</span>
            <span className="text-accent">{perPage}</span>
            <svg className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${dropdownOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          {dropdownOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setDropdownOpen(false)} />
              <div className="absolute left-0 bottom-full mb-1.5 w-36 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-lg p-1 z-40">
                {[5, 10, 20, 50].map(n => (
                  <button
                    key={n}
                    onClick={() => { onPerPageChange(n); onPageChange(1); setDropdownOpen(false); }}
                    className={`w-full text-left text-xs px-2.5 py-1.5 rounded-md font-semibold whitespace-nowrap transition-colors ${perPage === n ? "bg-primary/10 text-accent font-bold" : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white"}`}
                  >
                    {n} {label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Right: prev / page numbers / next */}
      <div className="flex items-center gap-1.5">
        <button
          disabled={activePage === 1}
          onClick={() => onPageChange(activePage - 1)}
          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition-all"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" /></svg>
        </button>
        {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
          <button
            key={p}
            onClick={() => onPageChange(p)}
            className={`min-w-8 h-8 flex items-center justify-center rounded-lg text-xs font-bold transition-all ${activePage === p ? "bg-primary text-white shadow-md shadow-primary/15" : "border border-slate-200 dark:border-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"}`}
          >
            {p}
          </button>
        ))}
        <button
          disabled={activePage === totalPages}
          onClick={() => onPageChange(activePage + 1)}
          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition-all"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" /></svg>
        </button>
      </div>
    </div>
  );
}
