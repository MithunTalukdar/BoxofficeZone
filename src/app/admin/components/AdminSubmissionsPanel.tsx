"use client";

import { useEffect, useMemo, useState } from "react";
import { SkeletonList } from "./Skeleton";
import AdminSubmissionDetail, { type SubmissionRow, selectionBadgeClass, submissionBadgeClass } from "./AdminSubmissionDetail";

const SUBMISSION_STATUS_OPTIONS = ["In Consideration", "Disqualified", "Withdrawn"] as const;
const SELECTION_STATUS_OPTIONS = [
  "Under Review", "Selected", "Not Selected", "Award/Prize Winner", "Nominee",
  "Finalist", "Semi-Finalist", "Quarter-Finalist", "Group Stage", "Honourable Mention", "Undecided",
] as const;

type GroupBy = "none" | "project" | "festival" | "creator";

type Totals = {
  totalCount: number;
  totalPaid: number;
  bySubmissionStatus: Record<string, number>;
  bySelectionStatus: Record<string, number>;
};

function money(n: number) {
  try {
    return n.toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  } catch {
    return `$${n.toFixed(0)}`;
  }
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function IconChevron({ open }: { open: boolean }) {
  return (
    <svg className={`w-4 h-4 shrink-0 transition-transform ${open ? "rotate-90" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
    </svg>
  );
}

function SubmissionTable({ rows, onSelect }: { rows: SubmissionRow[]; onSelect: (row: SubmissionRow) => void }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-100 dark:border-slate-800 text-left">
            <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Project</th>
            <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Creator</th>
            <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Festival</th>
            <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Category</th>
            <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Submission</th>
            <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Selection</th>
            <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Paid</th>
            <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Submitted</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr
              key={s.id}
              onClick={() => onSelect(s)}
              className="border-b border-slate-50 dark:border-slate-800/60 last:border-0 cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
            >
              <td className="px-4 py-3">
                <p className="font-bold text-slate-800 dark:text-white truncate max-w-[220px]">{s.project.title}</p>
                <p className="text-xs text-slate-400">{s.trackingNumber}</p>
              </td>
              <td className="px-4 py-3">
                <p className="text-slate-700 dark:text-slate-200">{s.creator.name}</p>
                <p className="text-xs text-slate-400">{s.creator.email}</p>
              </td>
              <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{s.festival.name}</td>
              <td className="px-4 py-3 text-slate-500">{s.category.name}</td>
              <td className="px-4 py-3">
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full whitespace-nowrap ${submissionBadgeClass(s.submissionStatus)}`}>{s.submissionStatus}</span>
              </td>
              <td className="px-4 py-3">
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full whitespace-nowrap ${selectionBadgeClass(s.selectionStatus)}`}>{s.selectionStatus}</span>
              </td>
              <td className="px-4 py-3 font-bold text-slate-800 dark:text-white whitespace-nowrap">{money(s.totalPaid)}</td>
              <td className="px-4 py-3 text-slate-400 text-xs whitespace-nowrap">{fmtDate(s.submittedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function AdminSubmissionsPanel() {
  const [rows, setRows] = useState<SubmissionRow[] | null>(null);
  const [totals, setTotals] = useState<Totals | null>(null);
  const [festivalOptions, setFestivalOptions] = useState<{ id: string; name: string }[]>([]);
  const [truncated, setTruncated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [query, setQuery] = useState("");
  const [festivalFilter, setFestivalFilter] = useState("");
  const [submissionStatusFilter, setSubmissionStatusFilter] = useState("");
  const [selectionStatusFilter, setSelectionStatusFilter] = useState("");
  const [groupBy, setGroupBy] = useState<GroupBy>("none");
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

  const [selected, setSelected] = useState<SubmissionRow | null>(null);

  const load = () => {
    setLoading(true);
    setLoadError("");
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (festivalFilter) params.set("festivalId", festivalFilter);
    if (submissionStatusFilter) params.set("submissionStatus", submissionStatusFilter);
    if (selectionStatusFilter) params.set("selectionStatus", selectionStatusFilter);
    fetch(`/api/v1/admin/submissions?${params.toString()}`)
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setRows(null);
          setTotals(null);
          setTruncated(false);
          setLoadError(json?.error?.message ?? "Could not load submissions.");
          return;
        }
        setRows(json.data.submissions ?? []);
        setTotals(json.data.totals ?? null);
        setFestivalOptions(json.data.festivalOptions ?? []);
        setTruncated(!!json.data.truncated);
      })
      .catch(() => {
        setRows(null);
        setTotals(null);
        setTruncated(false);
        setLoadError("Could not load submissions.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, festivalFilter, submissionStatusFilter, selectionStatusFilter]);

  const groups = useMemo(() => {
    if (!rows || groupBy === "none") return null;
    const map = new Map<string, { key: string; label: string; sub: string; rows: SubmissionRow[] }>();
    for (const r of rows) {
      let key: string, label: string, sub: string;
      if (groupBy === "project") {
        key = r.project.id;
        label = r.project.title;
        sub = r.trackingNumber;
      } else if (groupBy === "festival") {
        key = r.festival.id;
        label = r.festival.name;
        sub = `Organized by ${r.festival.organizerName}`;
      } else {
        key = r.creator.id;
        label = r.creator.name;
        sub = r.creator.email;
      }
      if (!map.has(key)) map.set(key, { key, label, sub, rows: [] });
      map.get(key)!.rows.push(r);
    }
    return Array.from(map.values()).sort((a, b) => b.rows.length - a.rows.length);
  }, [rows, groupBy]);

  const toggleGroup = (key: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  if (selected) {
    return <AdminSubmissionDetail submission={selected} onBack={() => setSelected(null)} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Submission Tracker</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Every submission across every festival — track by project, festival, or creator.
        </p>
      </div>

      {totals && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="glass rounded-lg p-3.5">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Total</p>
            <p className="text-lg font-black text-slate-800 dark:text-white">{totals.totalCount}</p>
          </div>
          <div className="glass rounded-lg p-3.5">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">In Consideration</p>
            <p className="text-lg font-black text-accent">{totals.bySubmissionStatus["In Consideration"] ?? 0}</p>
          </div>
          <div className="glass rounded-lg p-3.5">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Under Review</p>
            <p className="text-lg font-black text-amber-500">{totals.bySelectionStatus["Under Review"] ?? 0}</p>
          </div>
          <div className="glass rounded-lg p-3.5">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Selected</p>
            <p className="text-lg font-black text-[#1cac78]">{totals.bySelectionStatus["Selected"] ?? 0}</p>
          </div>
          <div className="glass rounded-lg p-3.5">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Disqualified / Withdrawn</p>
            <p className="text-lg font-black text-[#e22635]">{(totals.bySubmissionStatus["Disqualified"] ?? 0) + (totals.bySubmissionStatus["Withdrawn"] ?? 0)}</p>
          </div>
          <div className="glass rounded-lg p-3.5">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Revenue</p>
            <p className="text-lg font-black text-slate-800 dark:text-white">{money(totals.totalPaid)}</p>
          </div>
        </div>
      )}

      <div className="glass rounded-lg p-4 flex flex-col lg:flex-row gap-3">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by project, creator, or festival…"
          className="flex-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        />
        <select
          value={festivalFilter}
          onChange={(e) => setFestivalFilter(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all max-w-[220px]"
        >
          <option value="">All Festivals</option>
          {festivalOptions.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
        <select
          value={submissionStatusFilter}
          onChange={(e) => setSubmissionStatusFilter(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        >
          <option value="">All Submission Statuses</option>
          {SUBMISSION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          value={selectionStatusFilter}
          onChange={(e) => setSelectionStatusFilter(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        >
          <option value="">All Selection Statuses</option>
          {SELECTION_STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          value={groupBy}
          onChange={(e) => setGroupBy(e.target.value as GroupBy)}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm font-bold text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        >
          <option value="none">No Grouping</option>
          <option value="project">Group by Project</option>
          <option value="festival">Group by Festival</option>
          <option value="creator">Group by Creator</option>
        </select>
      </div>

      {truncated && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          Showing the 500 most recent matching submissions — narrow your search or filters to see more specific results.
        </p>
      )}

      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={6} /></div>
      ) : loadError ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : !rows || rows.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No submissions found.</div>
      ) : groupBy === "none" ? (
        <div className="glass rounded-lg overflow-hidden">
          <SubmissionTable rows={rows} onSelect={setSelected} />
        </div>
      ) : (
        <div className="space-y-3">
          {groups!.map((g) => {
            const isCollapsed = collapsedGroups.has(g.key);
            const groupRevenue = g.rows.reduce((sum, r) => sum + r.totalPaid, 0);
            return (
              <div key={g.key} className="glass rounded-lg overflow-hidden">
                <button
                  onClick={() => toggleGroup(g.key)}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 bg-slate-50/50 dark:bg-slate-900/50 hover:bg-slate-100/60 dark:hover:bg-slate-800/50 transition-colors text-left"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <IconChevron open={!isCollapsed} />
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-800 dark:text-white truncate">{g.label}</p>
                      <p className="text-xs text-slate-400 truncate">{g.sub}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0 text-xs">
                    <span className="font-bold text-slate-500 dark:text-slate-400">{g.rows.length} submission{g.rows.length !== 1 ? "s" : ""}</span>
                    <span className="font-black text-slate-800 dark:text-white">{money(groupRevenue)}</span>
                  </div>
                </button>
                {!isCollapsed && <SubmissionTable rows={g.rows} onSelect={setSelected} />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
