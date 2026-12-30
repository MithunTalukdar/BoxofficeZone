"use client";

import { panelJson, usePanelRequest } from "@/hooks/usePanelRequest";

import { useState } from "react";
import { SkeletonList } from "./Skeleton";
import { toCsv, downloadCsv } from "@/lib/csv";

type Row = {
  id: string;
  type: "submission" | "ticket" | "donation";
  festivalId: string;
  festivalName: string;
  party: string;
  amount: number;
  currency: string;
  commission: number;
  createdAt: string;
};

const TYPE_LABEL: Record<Row["type"], string> = {
  submission: "Submission Fee",
  ticket: "Ticket Sale",
  donation: "Donation",
};
const TYPE_COLOR: Record<Row["type"], string> = {
  submission: "#0177cf",
  ticket: "#1cac78",
  donation: "#f59e0b",
};

function money(n: number, currency = "USD") {
  // `currency` is often stored as a display string like "CAD (C$)" rather
  // than a bare ISO 4217 code, and Intl throws on anything else.
  const code = currency.match(/^[A-Za-z]{3}/)?.[0].toUpperCase() ?? "USD";
  try {
    return n.toLocaleString(undefined, { style: "currency", currency: code, maximumFractionDigits: 2 });
  } catch {
    return `${code} ${n.toFixed(2)}`;
  }
}

const CSV_COLUMNS = [
  { header: "Type", value: (r: Row) => TYPE_LABEL[r.type] },
  { header: "Festival", value: (r: Row) => r.festivalName },
  { header: "Party", value: (r: Row) => r.party },
  { header: "Amount", value: (r: Row) => r.amount.toFixed(2) },
  { header: "Currency", value: (r: Row) => r.currency },
  { header: "Commission", value: (r: Row) => r.commission.toFixed(2) },
  { header: "Date", value: (r: Row) => new Date(r.createdAt).toISOString() },
];

export default function AdminTransactionsPanel() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [totals, setTotals] = useState<{ gross: number; commission: number } | null>(null);
  const [typeFilter, setTypeFilter] = useState<"" | Row["type"]>("");

  const { loading } = usePanelRequest(JSON.stringify([typeFilter]), async signal => {
    const params = new URLSearchParams();
    if (typeFilter) params.set("type", typeFilter);
    const json = await panelJson(`/api/v1/admin/transactions?${params.toString()}`, signal);
    if (signal.aborted) return;
    setRows(json.data?.rows ?? []);
    setTotals(json.data?.totals ?? null);
  }, () => { setRows([]); setTotals(null); });

  const exportCsv = () => {
    if (!rows || rows.length === 0) return;
    downloadCsv(`boxofficezone-transactions-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows, CSV_COLUMNS));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">Transactions</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Submission fees, ticket sales, and donations across every festival.</p>
        </div>
        <button
          onClick={exportCsv}
          disabled={!rows || rows.length === 0}
          className="btn-red text-sm px-5 py-2.5 flex items-center gap-2 shrink-0 disabled:opacity-50"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H8a2 2 0 01-2-2V5a2 2 0 012-2h6l6 6v10a2 2 0 01-2 2z" /></svg>
          Export CSV
        </button>
      </div>

      {totals && (
        <div className="grid grid-cols-2 gap-4">
          <div className="glass rounded-lg p-4">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Gross Total</p>
            <p className="text-xl font-black text-[#1cac78]">{money(totals.gross)}</p>
          </div>
          <div className="glass rounded-lg p-4">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Platform Commission</p>
            <p className="text-xl font-black text-accent">{money(totals.commission)}</p>
          </div>
        </div>
      )}

      <div className="glass rounded-lg p-4 flex gap-3">
        <select
          value={typeFilter}
          onChange={e => setTypeFilter(e.target.value as typeof typeFilter)}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        >
          <option value="">All Types</option>
          <option value="submission">Submission Fees</option>
          <option value="ticket">Ticket Sales</option>
          <option value="donation">Donations</option>
        </select>
      </div>

      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={6} /></div>
      ) : !rows || rows.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No transactions found.</div>
      ) : (
        <div className="glass rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-left">
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Type</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Festival</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Party</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Amount</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Commission</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Date</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(r => (
                  <tr key={`${r.type}-${r.id}`} className="border-b border-slate-50 dark:border-slate-800/60 last:border-0">
                    <td className="px-4 py-3">
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full" style={{ color: TYPE_COLOR[r.type], backgroundColor: `${TYPE_COLOR[r.type]}1a` }}>
                        {TYPE_LABEL[r.type]}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-700 dark:text-slate-200 truncate max-w-[200px]">{r.festivalName}</td>
                    <td className="px-4 py-3 text-slate-500">{r.party}</td>
                    <td className="px-4 py-3 font-bold text-slate-800 dark:text-white">{money(r.amount, r.currency)}</td>
                    <td className="px-4 py-3 text-accent font-bold">{r.commission > 0 ? money(r.commission, r.currency) : "—"}</td>
                    <td className="px-4 py-3 text-xs text-slate-400">{new Date(r.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
