"use client";

import { useEffect, useState } from "react";
import { exportCsv, exportXls, exportPdf } from "./transactionsShared";

const REPORT_TYPES = ["All Transactions Report", "All Submissions Report", "All Tickets Report", "All Marketing Services Report", "All Design Services Report", "All Membership Plans Report", "All Payouts Report"];

type RangePreset = "7d" | "1m" | "3m" | "6m" | "1y" | "2y" | "custom";

const PRESETS: { key: RangePreset; label: string }[] = [
  { key: "7d", label: "7 Days" },
  { key: "1m", label: "1 Month" },
  { key: "3m", label: "3 Months" },
  { key: "6m", label: "6 Months" },
  { key: "1y", label: "1 Year" },
  { key: "2y", label: "2 Years" },
  { key: "custom", label: "Custom" },
];

type Txn = { id: string; date: string; type: string; details: string; amount: number; status: string };
type PayoutRow = { id: string; type: "on_demand" | "auto"; netAmount: number; status: string; requestedAt: string; paidAt: string | null };
type DesignRequest = { id: string; date: string; serviceTitle: string; designName: string | null; status: string };

type Download = { filename: string; date: string };

const DOWNLOADS_STORAGE_KEY = "bz-creator-report-downloads";

function loadDownloads(): Download[] {
  try {
    const raw = localStorage.getItem(DOWNLOADS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Download[]) : [];
  } catch {
    return [];
  }
}

function saveDownloads(list: Download[]) {
  try {
    localStorage.setItem(DOWNLOADS_STORAGE_KEY, JSON.stringify(list.slice(0, 5)));
  } catch {
    // localStorage unavailable (private mode, etc.) — the download itself
    // already succeeded, losing the recent-downloads list isn't fatal.
  }
}

function toDisplay(d: Date) {
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  return `${day}-${month}-${d.getFullYear()}`;
}

function parseDisplay(s: string) {
  const m = s.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : "";
}

const money = (n: number) => `$${n.toFixed(2)}`;

export default function ReportsPanel() {
  const [transactions, setTransactions] = useState<Txn[]>([]);
  const [payouts, setPayouts] = useState<PayoutRow[]>([]);
  const [designRequests, setDesignRequests] = useState<DesignRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [downloads, setDownloads] = useState<Download[]>([]);

  const loadLedger = () => {
    setLoading(true);
    setLoadError("");
    const getJson = async (url: string, label: string) => {
      const r = await fetch(url);
      const j = await r.json().catch(() => null);
      if (!r.ok) throw new Error(j?.error?.message ?? `Couldn't load ${label}.`);
      return j?.data ?? [];
    };
    Promise.all([
      getJson("/api/v1/creator/transactions", "transactions"),
      getJson("/api/v1/creator/payouts", "payouts"),
      getJson("/api/v1/creator/design-services", "design services"),
    ])
      .then(([txns, po, ds]) => { setTransactions(txns); setPayouts(po); setDesignRequests(ds); })
      .catch((err) => {
        setLoadError(err instanceof Error && err.message ? err.message : "Couldn't load report data. Please retry before generating.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(() => {
      setDownloads(loadDownloads());
      loadLedger();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const [reportType, setReportType] = useState(REPORT_TYPES[0]);
  const [preset, setPreset] = useState<RangePreset>("1m");
  const [dateFrom, setDateFrom] = useState<string>(() => {
    const d = new Date(); d.setMonth(d.getMonth() - 1); return toDisplay(d);
  });
  const [dateTo, setDateTo] = useState<string>(() => toDisplay(new Date()));

  const applyPreset = (key: RangePreset) => {
    setPreset(key);
    const now = new Date();
    if (key === "7d") {
      const s = new Date(now); s.setDate(now.getDate() - 7);
      setDateFrom(toDisplay(s)); setDateTo(toDisplay(now));
    } else if (key === "1m") {
      const s = new Date(now); s.setMonth(now.getMonth() - 1);
      setDateFrom(toDisplay(s)); setDateTo(toDisplay(now));
    } else if (key === "3m") {
      const s = new Date(now); s.setMonth(now.getMonth() - 3);
      setDateFrom(toDisplay(s)); setDateTo(toDisplay(now));
    } else if (key === "6m") {
      const s = new Date(now); s.setMonth(now.getMonth() - 6);
      setDateFrom(toDisplay(s)); setDateTo(toDisplay(now));
    } else if (key === "1y") {
      const s = new Date(now); s.setFullYear(now.getFullYear() - 1);
      setDateFrom(toDisplay(s)); setDateTo(toDisplay(now));
    } else if (key === "2y") {
      const s = new Date(now); s.setFullYear(now.getFullYear() - 2);
      setDateFrom(toDisplay(s)); setDateTo(toDisplay(now));
    }
  };
  const [format, setFormat] = useState<"csv" | "pdf" | "xlsx">("csv");
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState(false);
  const [generateError, setGenerateError] = useState("");

  const handleGenerate = () => {
    const from = parseDisplay(dateFrom);
    const to = parseDisplay(dateTo);
    const inRange = (iso: string) => (!from || iso.slice(0, 10) >= from) && (!to || iso.slice(0, 10) <= to);

    let headers: string[];
    let rows: string[][];

    if (reportType === "All Payouts Report") {
      const filtered = payouts.filter((p) => inRange(p.requestedAt));
      headers = ["Requested", "Type", "Net Amount", "Status", "Paid On"];
      rows = filtered.map((p) => [
        p.requestedAt.slice(0, 10),
        p.type === "auto" ? "Auto Withdraw" : "On-Demand",
        money(p.netAmount),
        p.status,
        p.paidAt ? p.paidAt.slice(0, 10) : "—",
      ]);
    } else if (reportType === "All Design Services Report") {
      const filtered = designRequests.filter((d) => inRange(d.date));
      headers = ["Date", "Service", "Design Name", "Status"];
      rows = filtered.map((d) => [d.date, d.serviceTitle, d.designName ?? "—", d.status]);
    } else {
      const typeFilter: Record<string, string | null> = {
        "All Transactions Report": null,
        "All Submissions Report": "Submissions",
        "All Tickets Report": "Tickets",
        "All Marketing Services Report": "Marketing Services",
        "All Membership Plans Report": "Membership Plans",
      };
      const wanted = typeFilter[reportType];
      const filtered = transactions.filter((t) => inRange(t.date) && (!wanted || t.type === wanted));
      headers = ["Date", "Type", "Details", "Amount", "Status"];
      rows = filtered.map((t) => [t.date, t.type, t.details, money(t.amount), t.status]);
    }

    if (rows.length === 0) {
      setGenerateError("No data in that date range for this report.");
      return;
    }
    setGenerateError("");
    setGenerating(true);

    const filename = `${reportType.replace(/\s+/g, "_")}_${dateFrom}_to_${dateTo}`;
    setTimeout(() => {
      if (format === "csv") exportCsv(headers, rows, filename);
      else if (format === "xlsx") exportXls(headers, rows, filename, reportType);
      else exportPdf(reportType, headers, rows, filename);

      const ext = format === "xlsx" ? "xlsx" : format;
      const next = [{ filename: `${filename}.${ext}`, date: toDisplay(new Date()) }, ...downloads].slice(0, 5);
      setDownloads(next);
      saveDownloads(next);

      setGenerating(false);
      setGenerated(true);
      setTimeout(() => setGenerated(false), 3000);
    }, 400);
  };

  const totalSubmissions = transactions.filter((t) => t.type === "Submissions").length;
  const ticketsPurchased = transactions.filter((t) => t.type === "Tickets").length;
  const totalSpent = transactions
    .filter((t) => t.type === "Submissions" || t.type === "Tickets" || t.type === "Membership Plans" || t.type === "Marketing Services")
    .reduce((sum, t) => sum + t.amount, 0);
  const refundsReceived = transactions.filter((t) => t.status === "Refunded").reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Reports</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Download detailed reports for your submissions, tickets, and transactions.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Report Builder */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <h2 className="text-base font-bold text-slate-800 dark:text-white">Build Your Report</h2>

          {loadError && (
            <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50/70 dark:bg-red-950/30 px-4 py-3 text-xs text-red-700 dark:text-red-300">
              <span className="font-semibold">{loadError}</span>
              <button type="button" onClick={loadLedger} className="px-3 py-1 rounded-lg border border-red-200 dark:border-red-800 font-bold hover:bg-red-100/60 dark:hover:bg-red-900/30 shrink-0">Retry</button>
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2 block">Report Type</label>
            <div className="grid grid-cols-2 gap-2">
              {REPORT_TYPES.map(rt => (
                <button
                  key={rt}
                  onClick={() => { setReportType(rt); setGenerateError(""); }}
                  className={`py-2.5 px-3 rounded-lg text-xs font-bold border transition-all text-left ${reportType === rt ? "bg-primary/10 border-primary text-accent" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/30"}`}
                >
                  {rt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2 block">Quick Range</label>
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
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2 block">Date From</label>
              <input
                type="text"
                value={dateFrom}
                onChange={e => { setDateFrom(e.target.value); setPreset("custom"); }}
                placeholder="DD-MM-YYYY"
                maxLength={10}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 tabular-nums"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2 block">Date To</label>
              <input
                type="text"
                value={dateTo}
                onChange={e => { setDateTo(e.target.value); setPreset("custom"); }}
                placeholder="DD-MM-YYYY"
                maxLength={10}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30 tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2 block">Export Format</label>
            <div className="flex gap-2">
              {(["csv", "pdf", "xlsx"] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFormat(f)}
                  className={`flex-1 py-2.5 rounded-lg text-xs font-bold border uppercase transition-all ${format === f ? "bg-primary border-primary text-white" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/40"}`}
                >
                  .{f}
                </button>
              ))}
            </div>
          </div>

          {generateError && <p className="text-xs font-semibold text-red-500">{generateError}</p>}

          <button
            onClick={handleGenerate}
            disabled={generating || loading}
            className={`w-full py-3 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${generated ? "bg-green-500 text-white" : "bg-primary hover:bg-primary/90 text-white disabled:opacity-60"}`}
          >
            {generating ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                Generating Report…
              </>
            ) : generated ? (
              "Report Ready — Download Started!"
            ) : loading ? (
              "Loading your data…"
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                Generate & Download Report
              </>
            )}
          </button>
        </div>

        {/* Quick Stats */}
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-4">Quick Summary</p>
            <div className="space-y-3">
              {[
                { label: "Total Submissions", value: loading ? "…" : String(totalSubmissions) },
                { label: "Total Spent", value: loading ? "…" : money(totalSpent) },
                { label: "Tickets Purchased", value: loading ? "…" : String(ticketsPurchased) },
                { label: "Refunds Received", value: loading ? "…" : money(refundsReceived) },
              ].map(s => (
                <div key={s.label} className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">{s.label}</span>
                  <span className="text-sm font-bold text-slate-800 dark:text-white">{s.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-4">Recent Downloads</p>
            {downloads.length > 0 ? (
              <div className="space-y-2 text-xs text-slate-500">
                {downloads.map((d, i) => (
                  <p key={i} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 min-w-0 truncate"><span>📄</span> <span className="truncate">{d.filename}</span></span>
                    <span className="shrink-0 text-slate-400">{d.date}</span>
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">No reports generated yet on this device.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
