"use client";

import { panelJson, usePanelRequest } from "@/hooks/usePanelRequest";

import { useEffect, useState } from "react";
import { SkeletonCard } from "../Skeleton";
import { RankedTable, CountryHeatGrid } from "../charts/AdminCharts";

type TopPerformersData = {
  topProjectCategories: { name: string; count: number }[];
  topGenres: { name: string; count: number }[];
  topFestivalCategories: { name: string; count: number }[];
  topFestivals: { festivalId: string; festivalName: string; submissions: number; revenue: number }[];
};

type FestivalOption = { id: string; name: string };

function money(n: number) {
  return n.toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

const DAY_MS = 24 * 60 * 60 * 1000;

export default function TopPerformersTab() {
  const [from, setFrom] = useState(() => new Date(Date.now() - 365 * DAY_MS).toISOString().slice(0, 10));
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [country, setCountry] = useState("");
  const [festivalId, setFestivalId] = useState("");
  const [festivals, setFestivals] = useState<FestivalOption[]>([]);

  const [data, setData] = useState<TopPerformersData | null>(null);
  const [countryBreakdown, setCountryBreakdown] = useState<{ country: string; count: number }[] | null>(null);

  useEffect(() => {
    fetch("/api/v1/admin/festivals")
      .then(r => r.json())
      .then(json => setFestivals((json.data ?? []).map((f: { id: string; name: string }) => ({ id: f.id, name: f.name }))))
      .catch(() => setFestivals([]));
  }, []);

  const { loading } = usePanelRequest(JSON.stringify([from, to, country, festivalId]), async signal => {
    const params = new URLSearchParams({ from: new Date(from).toISOString(), to: new Date(to).toISOString() });
    if (country) params.set("country", country);
    if (festivalId) params.set("festivalId", festivalId);
    const [tp, sub] = await Promise.all([
      panelJson(`/api/v1/admin/analytics/top-performers?${params.toString()}`, signal),
      panelJson(`/api/v1/admin/analytics/submissions?${params.toString()}`, signal),
    ]);
    if (signal.aborted) return;
    setData(tp.data ?? null);
    setCountryBreakdown(sub.data?.byCountry ?? null);
  }, () => { setData(null); setCountryBreakdown(null); });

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
          Country
          <input type="text" placeholder="e.g. India" value={country} onChange={e => setCountry(e.target.value)} className="text-xs px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 w-36" />
        </label>
        <label className="text-xs font-bold text-slate-500 flex flex-col gap-1">
          Event
          <select value={festivalId} onChange={e => setFestivalId(e.target.value)} className="text-xs px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 w-48">
            <option value="">All festivals</option>
            {festivals.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </label>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : !data ? (
        <div className="glass rounded-lg p-8 text-center">
          <p className="text-sm text-slate-500">Couldn&apos;t load top performers analytics.</p>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="glass rounded-lg p-6">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Top Project Categories</p>
              {data.topProjectCategories.length === 0 ? <p className="text-sm text-slate-500">No data in this range.</p> : <RankedTable items={data.topProjectCategories.map(c => ({ label: c.name, value: c.count }))} />}
            </div>
            <div className="glass rounded-lg p-6">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Top Genres</p>
              {data.topGenres.length === 0 ? <p className="text-sm text-slate-500">No data in this range.</p> : <RankedTable items={data.topGenres.map(g => ({ label: g.name, value: g.count }))} />}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="glass rounded-lg p-6">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Top Festival Categories</p>
              {data.topFestivalCategories.length === 0 ? <p className="text-sm text-slate-500">No data in this range.</p> : <RankedTable items={data.topFestivalCategories.map(c => ({ label: c.name, value: c.count }))} />}
            </div>
            <div className="glass rounded-lg p-6">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Top Festivals — by Revenue</p>
              {data.topFestivals.length === 0 ? <p className="text-sm text-slate-500">No data in this range.</p> : (
                <RankedTable items={data.topFestivals.map(f => ({ label: f.festivalName, sublabel: `${f.submissions} submissions`, value: f.revenue }))} formatValue={money} />
              )}
            </div>
          </div>

          <div className="glass rounded-lg p-6">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Country-wise Submissions</p>
            {!countryBreakdown || countryBreakdown.length === 0 ? (
              <p className="text-sm text-slate-500">No country data in this range.</p>
            ) : (
              <CountryHeatGrid items={countryBreakdown.map(c => ({ country: c.country, value: c.count }))} />
            )}
          </div>
        </>
      )}
    </div>
  );
}
