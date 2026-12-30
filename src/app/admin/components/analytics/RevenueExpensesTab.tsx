"use client";

import { panelJson, usePanelRequest } from "@/hooks/usePanelRequest";

import { useState } from "react";
import { SkeletonCard } from "../Skeleton";
import { AreaTrendChart, MiniLineChart, StackedBar, RankedTable } from "../charts/AdminCharts";

type RevenueData = {
  gross: number;
  breakdown: {
    submissions: number;
    tickets: number;
    donations: number;
    marketing: number;
    memberships: number;
    design: { amount: number; approximate: boolean };
  };
  trend: { bucket: string; submissions: number; tickets: number; donations: number }[];
};

type ExpenseData = {
  refunds: { festivals: { amount: number; count: number }; creators: { amount: number; count: number }; total: number };
  payouts: { tracked: false; note: string };
  other: { tracked: false; amount: number };
  totalExpenses: number;
};

type CommissionData = {
  totalCommission: number;
  defaultCommissionRate: number;
  trend: { bucket: string; commission: number }[];
  topFestivals: { festivalId: string; festivalName: string; revenue: number; commission: number }[];
  topProjects: { projectId: string; projectTitle: string; commission: number }[];
};

function money(n: number) {
  return n.toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

function StatCard({ label, value, color }: { label: string; value: string | number; color?: string }) {
  return (
    <div className="glass rounded-lg p-4">
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">{label}</p>
      <p className="text-lg font-black" style={{ color: color ?? undefined }}>{value}</p>
    </div>
  );
}

const DAY_MS = 24 * 60 * 60 * 1000;

const GRANULARITIES = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
  { key: "year", label: "Year" },
] as const;
type Granularity = typeof GRANULARITIES[number]["key"];

export default function RevenueExpensesTab() {
  const [from, setFrom] = useState(() => new Date(Date.now() - 90 * DAY_MS).toISOString().slice(0, 10));
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [groupBy, setGroupBy] = useState<Granularity>("day");

  const [revenue, setRevenue] = useState<RevenueData | null>(null);
  const [expenses, setExpenses] = useState<ExpenseData | null>(null);
  const [commission, setCommission] = useState<CommissionData | null>(null);

  const { loading } = usePanelRequest(JSON.stringify([from, to, groupBy]), async signal => {
    const params = new URLSearchParams({ from: new Date(from).toISOString(), to: new Date(to).toISOString(), groupBy });
    const [rev, exp, com] = await Promise.all([
      panelJson(`/api/v1/admin/analytics/revenue?${params.toString()}`, signal),
      panelJson(`/api/v1/admin/analytics/expenses?${params.toString()}`, signal),
      panelJson(`/api/v1/admin/analytics/commission?${params.toString()}`, signal),
    ]);
    if (signal.aborted) return;
    setRevenue(rev.data ?? null);
    setExpenses(exp.data ?? null);
    setCommission(com.data ?? null);
  }, () => { setRevenue(null); setExpenses(null); setCommission(null); });

  const netRevenue = revenue && expenses ? revenue.gross - expenses.refunds.total : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs font-bold text-slate-500 flex flex-col gap-1">
          From
          <input type="date" value={from} onChange={e => setFrom(e.target.value)} className="text-xs px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
        </label>
        <label className="text-xs font-bold text-slate-500 flex flex-col gap-1">
          To
          <input type="date" value={to} onChange={e => setTo(e.target.value)} className="text-xs px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
        </label>
        <div className="flex flex-col gap-1">
          <span className="text-xs font-bold text-slate-500">Group by</span>
          <div className="flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
            {GRANULARITIES.map(g => (
              <button
                key={g.key}
                onClick={() => setGroupBy(g.key)}
                className={`px-2.5 py-1.5 text-xs font-bold transition-colors ${
                  groupBy === g.key ? "bg-primary text-white" : "bg-white dark:bg-slate-900 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : !revenue || !expenses || !commission ? (
        <div className="glass rounded-lg p-8 text-center">
          <p className="text-sm text-slate-500">Couldn&apos;t load revenue analytics.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard label="Gross Revenue" value={money(revenue.gross)} />
            <StatCard label="Net Revenue" value={netRevenue !== null ? money(netRevenue) : "—"} color="#1cac78" />
            <StatCard label="Total Expenses (Refunds)" value={money(expenses.totalExpenses)} color="#e22635" />
            <StatCard label="Platform Commission Earned" value={money(commission.totalCommission)} color="#0177cf" />
          </div>

          <div className="glass rounded-lg p-4">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Gross Revenue Breakdown</p>
            <StackedBar
              segments={[
                { key: "submissions", label: "Submissions", value: revenue.breakdown.submissions, className: "bg-[#2a78d6] dark:bg-[#3987e5]" },
                { key: "tickets", label: "Tickets", value: revenue.breakdown.tickets, className: "bg-[#eb6834] dark:bg-[#d95926]" },
                { key: "donations", label: "Donations", value: revenue.breakdown.donations, className: "bg-[#1baf7a] dark:bg-[#199e70]" },
                { key: "marketing", label: "Marketing", value: revenue.breakdown.marketing, className: "bg-[#eda100] dark:bg-[#c98500]" },
                { key: "memberships", label: "Memberships", value: revenue.breakdown.memberships, className: "bg-[#e87ba4] dark:bg-[#d55181]" },
                { key: "design", label: "Design (approx.)", value: revenue.breakdown.design.amount, className: "bg-[#4a3aa7] dark:bg-[#9085e9]" },
              ]}
            />
            <p className="text-[10px] text-slate-400 mt-2">Design revenue is sourced from organizer-reported bookkeeping, not a platform transaction record — treat it as approximate.</p>
          </div>

          <div className="glass rounded-lg p-4">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Revenue Trend — Date Range</p>
            <AreaTrendChart
              days={revenue.trend.map(r => r.bucket)}
              series={[
                { name: "Submission Fees", data: revenue.trend.map(r => r.submissions) },
                { name: "Ticket Sales", data: revenue.trend.map(r => r.tickets) },
                { name: "Donations", data: revenue.trend.map(r => r.donations) },
              ]}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="glass rounded-lg p-4">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Commission Trend</p>
              <MiniLineChart days={commission.trend.map(r => r.bucket)} data={commission.trend.map(r => r.commission)} formatValue={money} />
              <p className="text-[10px] text-slate-400 mt-2">Default rate {commission.defaultCommissionRate}% — per-festival overrides apply where set.</p>
            </div>
            <div className="glass rounded-lg p-4 space-y-3">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Expenses Breakdown</p>
              <StackedBar
                segments={[
                  { key: "festival-refunds", label: "Refunds — Festivals", value: expenses.refunds.festivals.amount, className: "bg-[#e34948] dark:bg-[#e66767]" },
                  { key: "creator-refunds", label: "Refunds — Creators", value: expenses.refunds.creators.amount, className: "bg-[#eb6834] dark:bg-[#d95926]" },
                ]}
              />
              <p className="text-[10px] text-slate-400">Payouts: {expenses.payouts.note}</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="glass rounded-lg p-6">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Top Festivals — Commission Earned</p>
              <RankedTable items={commission.topFestivals.map(f => ({ label: f.festivalName, sublabel: `${money(f.revenue)} submission revenue`, value: f.commission }))} formatValue={money} />
            </div>
            <div className="glass rounded-lg p-6">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Top Projects — Commission Earned</p>
              <RankedTable items={commission.topProjects.map(p => ({ label: p.projectTitle, value: p.commission }))} formatValue={money} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
