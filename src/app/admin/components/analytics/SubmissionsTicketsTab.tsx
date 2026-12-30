"use client";

import { panelJson, usePanelRequest } from "@/hooks/usePanelRequest";

import { useEffect, useState } from "react";
import { SkeletonCard } from "../Skeleton";
import { AreaTrendChart, BarChart, RankedTable } from "../charts/AdminCharts";
import { toCsv, downloadCsv } from "@/lib/csv";
import CountryHeatmapCard from "../CountryHeatmapCard";

type Trend = { bucket: string; count: number; revenue: number }[];

type SubmissionData = {
  totals: { count: number; revenue: number };
  trend: Trend;
  byCountry: { country: string; count: number }[];
  byEvent: { festivalId: string; festivalName: string; count: number; revenue: number }[];
  byYear: { year: number; count: number }[];
};

type TicketData = {
  totals: { count: number; revenue: number };
  refunded: { count: number; amount: number };
  trend: Trend;
  byEvent: { festivalId: string; festivalName: string; count: number; revenue: number }[];
  byYear: { year: number; count: number }[];
};

type FestivalOption = { id: string; name: string };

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

export default function SubmissionsTicketsTab() {
  const [from, setFrom] = useState(() => new Date(Date.now() - 90 * DAY_MS).toISOString().slice(0, 10));
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [country, setCountry] = useState("");
  const [festivalId, setFestivalId] = useState("");
  const [groupBy, setGroupBy] = useState<Granularity>("day");
  const [festivals, setFestivals] = useState<FestivalOption[]>([]);

  const [submissions, setSubmissions] = useState<SubmissionData | null>(null);
  const [tickets, setTickets] = useState<TicketData | null>(null);

  useEffect(() => {
    fetch("/api/v1/admin/festivals")
      .then(r => r.json())
      .then(json => setFestivals((json.data ?? []).map((f: { id: string; name: string }) => ({ id: f.id, name: f.name }))))
      .catch(() => setFestivals([]));
  }, []);

  const { loading } = usePanelRequest(JSON.stringify([from, to, country, festivalId, groupBy]), async signal => {
    const params = new URLSearchParams({ from: new Date(from).toISOString(), to: new Date(to).toISOString(), groupBy });
    if (country) params.set("country", country);
    if (festivalId) params.set("festivalId", festivalId);
    const [sub, tix] = await Promise.all([
      panelJson(`/api/v1/admin/analytics/submissions?${params.toString()}`, signal),
      panelJson(`/api/v1/admin/analytics/tickets?${params.toString()}`, signal),
    ]);
    if (signal.aborted) return;
    setSubmissions(sub.data ?? null);
    setTickets(tix.data ?? null);
  }, () => { setSubmissions(null); setTickets(null); });

  const exportCsv = () => {
    if (!submissions) return;
    const rows = submissions.trend.map((r, i) => ({
      bucket: r.bucket,
      submissionCount: r.count,
      submissionRevenue: r.revenue,
      ticketCount: tickets?.trend[i]?.count ?? 0,
      ticketRevenue: tickets?.trend[i]?.revenue ?? 0,
    }));
    downloadCsv(
      `boxofficezone-submissions-tickets-${new Date().toISOString().slice(0, 10)}.csv`,
      toCsv(rows, [
        { header: "Date", value: r => r.bucket },
        { header: "Submissions", value: r => r.submissionCount },
        { header: "Submission Revenue", value: r => r.submissionRevenue.toFixed(2) },
        { header: "Tickets", value: r => r.ticketCount },
        { header: "Ticket Revenue", value: r => r.ticketRevenue.toFixed(2) },
      ])
    );
  };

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
        <label className="text-xs font-bold text-slate-500 flex flex-col gap-1">
          Country <span className="font-normal normal-case text-slate-400">(submissions only)</span>
          <input type="text" placeholder="e.g. India" value={country} onChange={e => setCountry(e.target.value)} className="text-xs px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 w-36" />
        </label>
        <label className="text-xs font-bold text-slate-500 flex flex-col gap-1">
          Event
          <select value={festivalId} onChange={e => setFestivalId(e.target.value)} className="text-xs px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 w-48">
            <option value="">All festivals</option>
            {festivals.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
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
        <button
          onClick={exportCsv}
          disabled={!submissions || submissions.trend.length === 0}
          className="ml-auto text-xs font-bold px-3 py-2 rounded-lg bg-primary text-white hover:bg-[#0166b3] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          Download CSV
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : !submissions || !tickets ? (
        <div className="glass rounded-lg p-8 text-center">
          <p className="text-sm text-slate-500">Couldn&apos;t load submissions/tickets analytics.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard label="Total Submissions" value={submissions.totals.count} />
            <StatCard label="Submission Revenue" value={money(submissions.totals.revenue)} />
            <StatCard label="Total Tickets Sold" value={tickets.totals.count} />
            <StatCard label="Ticket Revenue" value={money(tickets.totals.revenue)} />
            <StatCard label="Refunded Ticket Orders" value={tickets.refunded.count} color="#e22635" />
            <StatCard label="Refunded Amount" value={money(tickets.refunded.amount)} color="#e22635" />
          </div>

          <div className="glass rounded-lg p-4">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Submission vs. Ticket Revenue — Date Range</p>
            <AreaTrendChart
              days={submissions.trend.map(r => r.bucket)}
              series={[
                { name: "Submission Fees", data: submissions.trend.map(r => r.revenue) },
                { name: "Ticket Sales", data: tickets.trend.map(r => r.revenue) },
              ]}
            />
          </div>

          {submissions.byCountry.length > 0 && (
            <CountryHeatmapCard countries={submissions.byCountry.map((c) => ({ name: c.country, count: c.count }))} />
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {submissions.byCountry.length > 0 && (
              <div className="glass rounded-lg p-6">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Submissions by Country</p>
                <BarChart items={submissions.byCountry.map(c => ({ label: c.country, value: c.count }))} />
              </div>
            )}
            <div className="glass rounded-lg p-6">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Submissions by Year</p>
              <BarChart items={submissions.byYear.map(y => ({ label: String(y.year), value: y.count }))} />
            </div>
          </div>

          {submissions.byCountry.length > 0 && (
            <CountryHeatmapCard countries={submissions.byCountry.map((c) => ({ name: c.country, count: c.count }))} />
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="glass rounded-lg p-6">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Top Events — Submissions</p>
              <RankedTable items={submissions.byEvent.map(e => ({ label: e.festivalName, sublabel: money(e.revenue), value: e.count }))} />
            </div>
            <div className="glass rounded-lg p-6">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Top Events — Ticket Sales</p>
              <RankedTable items={tickets.byEvent.map(e => ({ label: e.festivalName, sublabel: money(e.revenue), value: e.count }))} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
