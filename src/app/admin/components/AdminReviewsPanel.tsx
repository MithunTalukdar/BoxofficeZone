"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";

type ReviewCriterion = { id: string; key: string; label: string; sortOrder: number; active: boolean };

type ReviewRow = {
  id: string;
  creator: { id: string; name: string; email: string; username: string | null };
  festival: { id: string; name: string; slug: string; organizerName: string };
  projectTitle: string | null;
  overall: number;
  categoryRatings: Record<string, number>;
  text: string;
  visibility: string;
  response: string | null;
  responseDate: string | null;
  hiddenByOrganizer: boolean;
  hiddenByAdmin: boolean;
  createdAt: string;
};

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function Stars({ n }: { n: number }) {
  return (
    <span className="text-amber-500 text-xs tracking-tight" aria-label={`${n} out of 5 stars`}>
      {"★".repeat(n)}
      <span className="text-slate-300 dark:text-slate-700">{"★".repeat(Math.max(0, 5 - n))}</span>
    </span>
  );
}

export default function AdminReviewsPanel() {
  const [rows, setRows] = useState<ReviewRow[] | null>(null);
  const [totalCount, setTotalCount] = useState(0);
  const [needsReplyCount, setNeedsReplyCount] = useState(0);
  const [hiddenCount, setHiddenCount] = useState(0);
  const [festivalOptions, setFestivalOptions] = useState<{ id: string; name: string }[]>([]);
  const [creatorOptions, setCreatorOptions] = useState<{ id: string; name: string }[]>([]);
  const [criteria, setCriteria] = useState<ReviewCriterion[]>([]);
  const [truncated, setTruncated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [festivalFilter, setFestivalFilter] = useState("");
  const [creatorFilter, setCreatorFilter] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState("");
  const [ratingFilter, setRatingFilter] = useState("");
  const [periodFilter, setPeriodFilter] = useState("");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const load = () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (festivalFilter) params.set("festivalId", festivalFilter);
    if (creatorFilter) params.set("creatorId", creatorFilter);
    if (visibilityFilter) params.set("visibility", visibilityFilter);
    if (ratingFilter) params.set("rating", ratingFilter);
    if (periodFilter) params.set("period", periodFilter);
    if (periodFilter === "custom") {
      if (customFrom) params.set("from", customFrom);
      if (customTo) params.set("to", customTo);
    }
    fetch(`/api/v1/admin/reviews?${params.toString()}`)
      .then((r) => r.json())
      .then((json) => {
        setRows(json.data?.reviews ?? []);
        setTotalCount(json.data?.totalCount ?? 0);
        setNeedsReplyCount(json.data?.needsReplyCount ?? 0);
        setHiddenCount(json.data?.hiddenCount ?? 0);
        setFestivalOptions(json.data?.festivalOptions ?? []);
        setCreatorOptions(json.data?.creatorOptions ?? []);
        setCriteria(json.data?.criteria ?? []);
        setTruncated(!!json.data?.truncated);
      })
      .catch(() => {
        setRows([]);
        setTotalCount(0);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, festivalFilter, creatorFilter, visibilityFilter, ratingFilter, periodFilter, customFrom, customTo]);

  const toggleHidden = async (row: ReviewRow) => {
    setBusyId(row.id);
    try {
      const res = await fetch(`/api/v1/admin/reviews/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hidden: !row.hiddenByAdmin }),
      });
      if (!res.ok) throw new Error();
      setRows((prev) => prev?.map((r) => (r.id === row.id ? { ...r, hiddenByAdmin: !row.hiddenByAdmin } : r)) ?? null);
      // Only counts toward "hidden" if it isn't already hidden the other way
      // (by the organizer) — flipping admin-hidden off doesn't un-hide it.
      if (!row.hiddenByOrganizer) {
        setHiddenCount((c) => Math.max(0, c + (row.hiddenByAdmin ? -1 : 1)));
      }
    } catch {
      alert("Failed to update this review. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const removeReview = async (row: ReviewRow) => {
    if (!confirm(`Permanently delete this review by ${row.creator.name}? This can't be undone.`)) return;
    setBusyId(row.id);
    try {
      const res = await fetch(`/api/v1/admin/reviews/${row.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setRows((prev) => prev?.filter((r) => r.id !== row.id) ?? null);
      setTotalCount((c) => Math.max(0, c - 1));
      if (row.hiddenByAdmin || row.hiddenByOrganizer) setHiddenCount((c) => Math.max(0, c - 1));
    } catch {
      alert("Failed to delete this review. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">Reviews & Ratings Moderation</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Every festival review across the platform — hide, unhide, or permanently remove any of them.
          </p>
        </div>
        <a
          href="/admin?section=review-criteria"
          className="shrink-0 inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-lg bg-primary/10 text-accent hover:bg-primary/20 transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          Manage Rating Categories
        </a>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="glass rounded-lg p-3.5">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Total Reviews</p>
          <p className="text-lg font-black text-slate-800 dark:text-white">{totalCount}</p>
        </div>
        <div className="glass rounded-lg p-3.5">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Needs Reply</p>
          <p className="text-lg font-black text-amber-500">{needsReplyCount}</p>
        </div>
        <div className="glass rounded-lg p-3.5">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Hidden Reviews</p>
          <p className="text-lg font-black text-[#e22635]">{hiddenCount}</p>
        </div>
        <div className="glass rounded-lg p-3.5">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Festivals w/ Reviews</p>
          <p className="text-lg font-black text-slate-800 dark:text-white">{festivalOptions.length}</p>
        </div>
      </div>

      <div className="glass rounded-lg p-4 flex flex-col sm:flex-row sm:flex-wrap gap-3">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by review text, creator, or festival…"
          className="flex-1 min-w-[200px] bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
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
          value={creatorFilter}
          onChange={(e) => setCreatorFilter(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all max-w-[220px]"
        >
          <option value="">All Creators</option>
          {creatorOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select
          value={visibilityFilter}
          onChange={(e) => setVisibilityFilter(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        >
          <option value="">All Statuses</option>
          <option value="visible">Visible</option>
          <option value="hidden">Hidden</option>
        </select>
        <select
          value={ratingFilter}
          onChange={(e) => setRatingFilter(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        >
          <option value="">All Ratings</option>
          <option value="low">Low Ratings (&le;2&#9733;)</option>
          <option value="high">High Ratings (&ge;4&#9733;)</option>
        </select>
        <select
          value={periodFilter}
          onChange={(e) => setPeriodFilter(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        >
          <option value="">All Time</option>
          <option value="today">Today</option>
          <option value="week">This Week</option>
          <option value="month">This Month</option>
          <option value="year">This Year</option>
          <option value="custom">Custom Range…</option>
        </select>
        {periodFilter === "custom" && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              max={customTo || undefined}
              className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
            />
            <span className="text-xs text-slate-400 shrink-0">to</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              min={customFrom || undefined}
              className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
            />
          </div>
        )}
      </div>

      {truncated && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          Showing the 500 most recent matching reviews — narrow your search or filters to see more specific results.
        </p>
      )}

      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={6} /></div>
      ) : !rows || rows.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No reviews found.</div>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => {
            const isOpen = expandedId === r.id;
            const busy = busyId === r.id;
            return (
              <div key={r.id} className="glass rounded-lg p-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-slate-800 dark:text-white">{r.creator.name}</p>
                      <span className="text-xs text-slate-400">{r.creator.email}</span>
                      <Stars n={r.overall} />
                      {r.hiddenByAdmin && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#e22635]/10 text-[#e22635]">HIDDEN BY ADMIN</span>
                      )}
                      {r.hiddenByOrganizer && !r.hiddenByAdmin && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-400/10 text-slate-500">HIDDEN BY ORGANIZER</span>
                      )}
                      {r.visibility === "private" && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-400/10 text-slate-500">PRIVATE</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      {r.festival.name} <span className="text-slate-300 dark:text-slate-600">·</span> Organizer: {r.festival.organizerName}
                      {r.projectTitle ? (
                        <>
                          {" "}<span className="text-slate-300 dark:text-slate-600">·</span> Project: {r.projectTitle}
                        </>
                      ) : null}
                      {" "}<span className="text-slate-300 dark:text-slate-600">·</span> {fmtDate(r.createdAt)}
                    </p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <a
                        href={r.creator.username ? `/creators/${r.creator.username}` : `/admin?section=creators&creatorId=${r.creator.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-bold px-2.5 py-1 rounded-md bg-primary/10 text-accent hover:bg-primary/20 transition-colors"
                      >
                        View Creator
                      </a>
                      <a
                        href={`/festivals/${r.festival.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-bold px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 transition-colors"
                      >
                        View Festival
                      </a>
                    </div>
                    <p className={`text-sm text-slate-600 dark:text-slate-300 mt-2 ${isOpen ? "" : "line-clamp-2"}`}>{r.text}</p>
                    {r.response && isOpen && (
                      <div className="mt-2 pl-3 border-l-2 border-slate-200 dark:border-slate-700">
                        <p className="text-xs font-bold text-slate-500">Organizer reply</p>
                        <p className="text-sm text-slate-600 dark:text-slate-300">{r.response}</p>
                      </div>
                    )}
                    {isOpen && Object.keys(r.categoryRatings).length > 0 && (
                      <div className="mt-3 grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                        {criteria
                          .filter((c) => r.categoryRatings[c.key] !== undefined)
                          .map((c) => (
                            <div key={c.key}>
                              <p className="text-slate-400 uppercase tracking-wide text-[9px] font-black">{c.label}</p>
                              <Stars n={r.categoryRatings[c.key]} />
                            </div>
                          ))}
                      </div>
                    )}
                    <button
                      onClick={() => setExpandedId(isOpen ? null : r.id)}
                      className="text-xs font-bold text-accent mt-2 hover:underline"
                    >
                      {isOpen ? "Show less" : "Show full review"}
                    </button>
                  </div>
                  <div className="flex sm:flex-col gap-2 shrink-0">
                    <button
                      disabled={busy}
                      onClick={() => toggleHidden(r)}
                      className="text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 disabled:opacity-50 transition-colors"
                    >
                      {r.hiddenByAdmin ? "Unhide" : "Hide"}
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => removeReview(r)}
                      className="text-xs font-bold px-3 py-1.5 rounded-lg border border-[#e22635]/30 text-[#e22635] hover:bg-[#e22635]/5 disabled:opacity-50 transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
