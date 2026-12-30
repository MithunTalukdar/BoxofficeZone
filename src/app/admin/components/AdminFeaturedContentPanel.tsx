"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";
import { BannerList } from "./AdminDashboardBannersPanel";

const MAX_FEATURED = 6;

type Kind = "project" | "festival";
type DashboardTab = "creator" | "organizer";
type SubTab = "featured" | "banner";

// Which FeaturedPicker `kind` each dashboard's "Featured" subcategory curates
// — the creator dashboard features a festival spotlight, the organizer
// dashboard features a project spotlight — same mapping the promo banner
// subcategory uses (BannerList derives entityType from `dashboard` the same way).
const FEATURED_KIND: Record<DashboardTab, Kind> = { creator: "festival", organizer: "project" };

type FeaturedRow = {
  id: string; // FeaturedProject/FeaturedFestival id
  startAt: string | null;
  endAt: string | null;
  project?: { id: string; title: string; slug: string; coverImage: string | null; visibility: string; creator: { id: string; name: string } };
  festival?: { id: string; name: string; slug: string; logo: string | null; visibility: string; organizer: { id: string; name: string } };
};

type Candidate = {
  id: string;
  title?: string; // project
  name?: string; // festival
  coverImage?: string | null;
  logo?: string | null;
  visibility: string;
  creator?: { id: string; name: string };
  organizer?: { id: string; name: string };
};

function scheduleLabel(row: FeaturedRow) {
  const now = new Date();
  const start = row.startAt ? new Date(row.startAt) : null;
  const end = row.endAt ? new Date(row.endAt) : null;
  if (!start && !end) return { text: "Always on", className: "text-[#1cac78]" };
  if (start && now < start) return { text: `Starts ${start.toLocaleDateString()}`, className: "text-amber-500" };
  if (end && now > end) return { text: `Expired ${end.toLocaleDateString()}`, className: "text-[#e22635]" };
  if (end) return { text: `Until ${end.toLocaleDateString()}`, className: "text-accent" };
  return { text: `From ${start!.toLocaleDateString()}`, className: "text-accent" };
}

function FeaturedPicker({ kind }: { kind: Kind }) {
  const base = kind === "project" ? "projects" : "festivals";
  const label = kind === "project" ? "Project" : "Festival";
  const searcherLabel = kind === "project" ? "creator or project title" : "organizer or festival name";

  const [rows, setRows] = useState<FeaturedRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const [showAdd, setShowAdd] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Candidate[]>([]);
  const [searchError, setSearchError] = useState("");
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<Candidate | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [addBusy, setAddBusy] = useState(false);
  const [addError, setAddError] = useState("");

  const load = () => {
    setLoading(true);
    setLoadError("");
    fetch(`/api/v1/admin/featured/${base}`)
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setRows(null);
          setLoadError(json?.error?.message ?? `Could not load featured ${base}.`);
          return;
        }
        setRows(json.data);
      })
      .catch(() => {
        setRows(null);
        setLoadError(`Could not load featured ${base}.`);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base]);

  useEffect(() => {
    if (!showAdd) return;
    const t = setTimeout(() => {
      setSearching(true);
      setSearchError("");
      const params = new URLSearchParams({ q: query.trim() });
      fetch(`/api/v1/admin/featured/${base}/search?${params.toString()}`)
        .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
        .then(({ ok, json }) => {
          if (!ok || !json?.data) {
            setResults([]);
            setSearchError(json?.error?.message ?? "Search failed.");
            return;
          }
          setResults(json.data);
        })
        .catch(() => {
          setResults([]);
          setSearchError("Search failed.");
        })
        .finally(() => setSearching(false));
    }, 250);
    return () => clearTimeout(t);
  }, [query, showAdd, base]);

  const atCap = (rows?.length ?? 0) >= MAX_FEATURED;

  const openAdd = () => {
    setShowAdd(true);
    setQuery("");
    setResults([]);
    setPicked(null);
    setStartDate("");
    setEndDate("");
    setAddError("");
  };

  const confirmAdd = async () => {
    if (!picked) return;
    setAddBusy(true);
    setAddError("");
    try {
      const res = await fetch(`/api/v1/admin/featured/${base}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          [kind === "project" ? "projectId" : "festivalId"]: picked.id,
          startAt: startDate ? new Date(startDate).toISOString() : null,
          endAt: endDate ? new Date(endDate).toISOString() : null,
        }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setAddError(json?.error?.message || "Failed to add. Please try again.");
        return;
      }
      setShowAdd(false);
      load();
    } finally {
      setAddBusy(false);
    }
  };

  const removeRow = async (rowId: string) => {
    setBusyId(rowId);
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/featured/${base}/${rowId}`, { method: "DELETE" });
      if (res.ok) {
        setRows((prev) => prev?.filter((r) => r.id !== rowId) ?? prev);
      } else {
        const json = await res.json().catch(() => null);
        setActionError(json?.error?.message ?? "Could not remove item.");
      }
    } catch {
      setActionError("Could not remove item.");
    } finally {
      setBusyId(null);
    }
  };

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStart, setEditStart] = useState("");
  const [editEnd, setEditEnd] = useState("");

  const startEdit = (row: FeaturedRow) => {
    setEditingId(row.id);
    setEditStart(row.startAt ? row.startAt.slice(0, 10) : "");
    setEditEnd(row.endAt ? row.endAt.slice(0, 10) : "");
  };

  const saveEdit = async (rowId: string) => {
    setBusyId(rowId);
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/featured/${base}/${rowId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startAt: editStart ? new Date(editStart).toISOString() : null,
          endAt: editEnd ? new Date(editEnd).toISOString() : null,
        }),
      });
      if (res.ok) {
        setEditingId(null);
        load();
      } else {
        const json = await res.json().catch(() => null);
        setActionError(json?.error?.message ?? "Could not update schedule.");
      }
    } catch {
      setActionError("Could not update schedule.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          <span className="font-black text-slate-800 dark:text-white">{rows?.length ?? 0} of {MAX_FEATURED}</span> selected
        </p>
        <button
          type="button"
          onClick={openAdd}
          disabled={atCap}
          title={atCap ? `Remove one before adding another (max ${MAX_FEATURED}).` : undefined}
          className="text-xs font-bold px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary/90 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          + Add Featured {label}
        </button>
      </div>

      {actionError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
          {actionError}
        </div>
      )}

      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={3} /></div>
      ) : loadError ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : !rows || rows.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">Nothing featured yet.</div>
      ) : (
        <div className="space-y-2">
          {rows.map((row) => {
            const item = kind === "project" ? row.project! : row.festival!;
            const title = kind === "project" ? row.project!.title : row.festival!.name;
            const image = kind === "project" ? row.project!.coverImage : row.festival!.logo;
            const by = kind === "project" ? row.project!.creator.name : row.festival!.organizer.name;
            const sched = scheduleLabel(row);
            return (
              <div key={row.id} className="glass rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-4">
                  {image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={image} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-100 dark:border-slate-800" />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-black text-slate-400 shrink-0">
                      {title[0]?.toUpperCase() ?? "?"}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-black text-slate-800 dark:text-white truncate">{title}</p>
                    <p className="text-[11px] text-slate-400 truncate">{by} &middot; {item.visibility}</p>
                  </div>
                  <span className={`text-[11px] font-bold shrink-0 ${sched.className}`}>{sched.text}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button type="button" onClick={() => startEdit(row)} className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40 hover:text-accent transition-all">
                      Schedule
                    </button>
                    <button
                      type="button"
                      disabled={busyId === row.id}
                      onClick={() => removeRow(row.id)}
                      className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-[#e22635]/30 text-[#e22635] hover:bg-[#e22635]/10 transition-all disabled:opacity-50"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                {editingId === row.id && (
                  <div className="flex flex-col sm:flex-row sm:items-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">Start (optional)</p>
                      <input type="date" value={editStart} onChange={(e) => setEditStart(e.target.value)} className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">End (optional)</p>
                      <input type="date" value={editEnd} onChange={(e) => setEditEnd(e.target.value)} className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white" />
                    </div>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => setEditingId(null)} className="text-[11px] font-bold px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">
                        Cancel
                      </button>
                      <button type="button" disabled={busyId === row.id} onClick={() => saveEdit(row.id)} className="text-[11px] font-bold px-3 py-2 rounded-lg bg-primary text-white hover:bg-primary/90 transition-all disabled:opacity-50">
                        Save
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="relative w-full max-w-lg max-h-[85vh] overflow-y-auto bg-white dark:bg-[#0a0a0a] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">Add Featured {label}</h3>
                <p className="text-xs text-slate-400 mt-0.5">Search by {searcherLabel}, then optionally schedule it.</p>
              </div>
              <button type="button" onClick={() => setShowAdd(false)} className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            {!picked ? (
              <>
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search by ${searcherLabel}…`}
                  className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                />
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {searching ? (
                    <p className="text-xs text-slate-400 text-center py-4">Searching…</p>
                  ) : searchError ? (
                    <p className="text-xs text-red-600 dark:text-red-400 text-center py-4">{searchError}</p>
                  ) : !query.trim() ? (
                    <p className="text-xs text-slate-400 text-center py-4">Start typing to search.</p>
                  ) : results.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">No matches.</p>
                  ) : (
                    results.map((c) => {
                      const title = kind === "project" ? c.title! : c.name!;
                      const image = kind === "project" ? c.coverImage : c.logo;
                      const by = kind === "project" ? c.creator!.name : c.organizer!.name;
                      return (
                        <button
                          type="button"
                          key={c.id}
                          onClick={() => setPicked(c)}
                          className="w-full flex items-center gap-3 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-primary/40 hover:bg-primary/5 transition-all text-left"
                        >
                          {image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={image} alt="" className="w-9 h-9 rounded-lg object-cover shrink-0 border border-slate-100 dark:border-slate-800" />
                          ) : (
                            <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-black text-slate-400 shrink-0">
                              {title[0]?.toUpperCase() ?? "?"}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-800 dark:text-white truncate">{title}</p>
                            <p className="text-[10px] text-slate-400 truncate">{by} &middot; {c.visibility}</p>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3 p-3 rounded-lg border border-primary/30 bg-primary/5">
                  {(kind === "project" ? picked.coverImage : picked.logo) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={(kind === "project" ? picked.coverImage : picked.logo) as string} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-100 dark:border-slate-800" />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-black text-slate-400 shrink-0">?</div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-black text-slate-800 dark:text-white truncate">{kind === "project" ? picked.title : picked.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{kind === "project" ? picked.creator!.name : picked.organizer!.name}</p>
                  </div>
                  <button type="button" onClick={() => setPicked(null)} className="text-[11px] font-bold text-accent hover:underline shrink-0">Change</button>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="flex-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">Start date (optional)</p>
                    <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">End date (optional)</p>
                    <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white" />
                  </div>
                </div>
                <p className="text-[10px] text-slate-400">Leave both blank to feature it indefinitely (until you remove it).</p>

                {addError && <p className="text-[11px] text-[#e22635]">{addError}</p>}

                <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/60">
                  <button type="button" onClick={() => setPicked(null)} disabled={addBusy} className="btn-ghost text-xs px-4 py-2">
                    Back
                  </button>
                  <button type="button" onClick={confirmAdd} disabled={addBusy} className="btn-red text-xs px-6 py-2.5 disabled:opacity-50">
                    {addBusy ? "Adding…" : `Add to Featured`}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const SUB_TABS: { id: SubTab; label: string }[] = [
  { id: "featured", label: "Featured" },
  { id: "banner", label: "Promo Banner" },
];

export default function AdminFeaturedContentPanel() {
  const [dashboard, setDashboard] = useState<DashboardTab>("creator");
  const [subTab, setSubTab] = useState<SubTab>("featured");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Dashboard Features</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Curate each dashboard&apos;s Featured spotlight and promo carousel banner — separate from the Sponsorships placements on the public /projects and /festivals pages.
        </p>
      </div>

      <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-800/60 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setDashboard("creator")}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${dashboard === "creator" ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm" : "text-slate-500 dark:text-slate-400"}`}
        >
          Creator Dashboard
        </button>
        <button
          type="button"
          onClick={() => setDashboard("organizer")}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${dashboard === "organizer" ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm" : "text-slate-500 dark:text-slate-400"}`}
        >
          Organizer Dashboard
        </button>
      </div>

      <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
        {SUB_TABS.map((t, i) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-4 py-2.5 text-xs font-bold transition-all whitespace-nowrap ${i > 0 ? "border-l border-slate-200 dark:border-slate-700" : ""} ${subTab === t.id
              ? "bg-primary text-white"
              : "bg-white dark:bg-slate-900 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === "featured" ? (
        <FeaturedPicker key={dashboard} kind={FEATURED_KIND[dashboard]} />
      ) : (
        <BannerList key={dashboard} dashboard={dashboard} />
      )}
    </div>
  );
}
