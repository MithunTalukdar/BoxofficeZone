"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";
import { scheduleStatus, ScheduleEditor, ImageEditor } from "./sponsorshipEditorsShared";

type EntityType = "project" | "festival";
type SlotName = "grid" | "sponsor" | "spotlight" | "featured" | "banner";

type SearchResult = { id: string; title: string; image: string | null; ownerName: string };
type SlotRow = {
  id: string;
  entityId: string;
  title: string;
  image: string | null;
  ownerName: string;
  startAt: string | null;
  endAt: string | null;
  sortOrder: number;
  imageOverride: string | null;
};

const SLOT_TABS: { id: SlotName; label: string; description: string }[] = [
  { id: "sponsor", label: "Sponsor", description: "Marks the SPONSORED ribbon badge shown on the item's card. Many allowed, each permanent or scheduled." },
  { id: "grid", label: "Sponsor Grid", description: "Logo strip at the top of the page. Many allowed, each permanent or scheduled." },
  { id: "spotlight", label: "Spotlight", description: "Image-only sidebar card, with an optional custom image. Only one at a time — adding a new one replaces it." },
  { id: "featured", label: "Featured", description: "Secondary sidebar tiles. Up to two at a time." },
  { id: "banner", label: "Banner", description: "Inline promo banner shown in the browse list. Only one at a time." },
];

function SlotPanel({ entityType, slot, label, description }: { entityType: EntityType; slot: SlotName; label: string; description: string }) {
  const [rows, setRows] = useState<SlotRow[] | null>(null);
  const [cap, setCap] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [searchError, setSearchError] = useState("");
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setLoadError("");
    fetch(`/api/v1/admin/sponsorships/slots?entityType=${entityType}&slot=${slot}`)
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setRows(null);
          setLoadError(json?.error?.message ?? `Could not load ${label} placements.`);
          return;
        }
        setRows(json.data);
        setCap(json.cap ?? 1);
      })
      .catch(() => {
        setRows(null);
        setLoadError(`Could not load ${label} placements.`);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entityType, slot]);

  useEffect(() => {
    if (!query.trim()) {
      const t = setTimeout(() => { setResults(null); setSearchError(""); }, 0);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      setSearching(true);
      setSearchError("");
      fetch(`/api/v1/admin/sponsorships/search?entityType=${entityType}&q=${encodeURIComponent(query.trim())}`)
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
  }, [query, entityType]);

  const add = async (entityId: string) => {
    setBusyId(entityId);
    setActionError("");
    try {
      const res = await fetch("/api/v1/admin/sponsorships/slots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entityType, slot, entityId }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setQuery("");
        setResults(null);
        load();
      } else {
        setActionError(json?.error?.message ?? "Could not add item to slot.");
      }
    } catch {
      setActionError("Could not add item to slot.");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (id: string) => {
    setBusyId(id);
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/sponsorships/slots/${id}`, { method: "DELETE" });
      const json = await res.json().catch(() => null);
      if (res.ok) load();
      else setActionError(json?.error?.message ?? "Could not remove placement.");
    } catch {
      setActionError("Could not remove placement.");
    } finally {
      setBusyId(null);
    }
  };

  const setSchedule = async (id: string, startAt: string | null, endAt: string | null) => {
    setBusyId(id);
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/sponsorships/slots/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ startAt, endAt }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) load();
      else setActionError(json?.error?.message ?? "Could not update schedule.");
    } catch {
      setActionError("Could not update schedule.");
    } finally {
      setBusyId(null);
    }
  };

  const setImage = async (id: string, imageOverride: string | null) => {
    setBusyId(id);
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/sponsorships/slots/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageOverride }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) load();
      else setActionError(json?.error?.message ?? "Could not update image override.");
    } catch {
      setActionError("Could not update image override.");
    } finally {
      setBusyId(null);
    }
  };

  const existingIds = new Set((rows ?? []).map((r) => r.entityId));
  const ownerLabel = entityType === "project" ? "Creator" : "Organizer";
  const itemLabel = entityType === "project" ? "project" : "festival";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
        <span className="text-[11px] font-bold text-slate-400 shrink-0">
          {cap >= 1000 ? `${rows?.length ?? 0} used (no limit)` : `${rows?.length ?? 0} / ${cap} used`}
        </span>
      </div>

      <div className="glass rounded-lg p-4 relative">
        <div className="relative">
          <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${itemLabel}s by title or ${ownerLabel.toLowerCase()} name to add to ${label}…`}
            className="w-full pl-10 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
          />
        </div>

        {query.trim() && (
          <div className="mt-3 border-t border-slate-100 dark:border-slate-800 pt-3 space-y-1.5 max-h-72 overflow-y-auto">
            {searching ? (
              <p className="text-xs text-slate-400 text-center py-2">Searching…</p>
            ) : searchError ? (
              <p className="text-xs text-red-600 dark:text-red-400 text-center py-2">{searchError}</p>
            ) : !results?.length ? (
              <p className="text-xs text-slate-400 text-center py-2">No {itemLabel}s found for &quot;{query.trim()}&quot;.</p>
            ) : (
              results.map((r) => {
                const already = existingIds.has(r.id);
                return (
                  <div key={r.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60">
                    {r.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.image} alt="" className="w-8 h-8 rounded-md object-cover shrink-0 border border-slate-100 dark:border-slate-800" />
                    ) : (
                      <div className="w-8 h-8 rounded-md bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[10px] font-black text-slate-400 shrink-0">
                        {r.title[0]?.toUpperCase() ?? "?"}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-800 dark:text-white truncate">{r.title}</p>
                      <p className="text-[10px] text-slate-400 truncate">{ownerLabel}: {r.ownerName}</p>
                    </div>
                    <button
                      type="button"
                      disabled={already || busyId === r.id}
                      onClick={() => add(r.id)}
                      className="shrink-0 text-[11px] font-bold px-3 py-1.5 rounded-lg bg-primary text-white hover:bg-primary/90 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {already ? "Added" : "Add"}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}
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
      ) : !rows?.length ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">Nothing in {label} yet — search above to add one.</div>
      ) : (
        <div className="space-y-2">
          {rows.map((row) => (
            <div key={row.id} className="glass rounded-xl p-4 flex items-center gap-4 flex-wrap">
              {row.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={row.image} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-100 dark:border-slate-800" />
              ) : (
                <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-black text-slate-400 shrink-0">
                  {row.title[0]?.toUpperCase() ?? "?"}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-black text-slate-800 dark:text-white truncate flex items-center gap-2">
                  <span className="truncate">{row.title}</span>
                  <span className={`text-[11px] font-bold shrink-0 ${scheduleStatus(row).className}`}>{scheduleStatus(row).text}</span>
                </p>
                <p className="text-[11px] text-slate-400 truncate">{ownerLabel}: {row.ownerName}</p>
              </div>

              {(slot === "banner" || slot === "spotlight") && (
                <ImageEditor
                  row={row}
                  busy={busyId === row.id}
                  onSet={(imageOverride) => setImage(row.id, imageOverride)}
                  onClear={() => setImage(row.id, null)}
                />
              )}

              <ScheduleEditor
                row={row}
                busy={busyId === row.id}
                onSet={(startAt, endAt) => setSchedule(row.id, startAt, endAt)}
                onClearSchedule={() => setSchedule(row.id, null, null)}
              />

              <button
                type="button"
                disabled={busyId === row.id}
                onClick={() => remove(row.id)}
                className="shrink-0 text-[11px] font-bold px-3 py-1.5 rounded-lg border border-[#e22635]/30 text-[#e22635] hover:bg-[#e22635]/10 transition-all disabled:opacity-40"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function EntityTabPanel({ entityType }: { entityType: EntityType }) {
  const [slot, setSlot] = useState<SlotName>("sponsor");
  const active = SLOT_TABS.find((s) => s.id === slot)!;

  return (
    <div className="space-y-5">
      <div className="flex gap-2 flex-wrap">
        {SLOT_TABS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSlot(s.id)}
            className={`px-3.5 py-1.5 text-xs font-bold rounded-lg border transition-all ${slot === s.id
              ? "bg-primary text-white border-primary"
              : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary/40"
              }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <SlotPanel key={slot} entityType={entityType} slot={active.id} label={active.label} description={active.description} />
    </div>
  );
}

export default function AdminSponsorshipsPanel() {
  const [tab, setTab] = useState<EntityType>("project");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Sponsorships</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Manage the Sponsor Grid, Spotlight, Featured, and Banner placements shown on the projects and festivals pages.
        </p>
      </div>

      <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-800/60 rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setTab("project")}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${tab === "project" ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm" : "text-slate-500 dark:text-slate-400"}`}
        >
          Creators (Projects)
        </button>
        <button
          type="button"
          onClick={() => setTab("festival")}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${tab === "festival" ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm" : "text-slate-500 dark:text-slate-400"}`}
        >
          Festival Organizers (Festivals)
        </button>
      </div>

      <EntityTabPanel key={tab} entityType={tab} />
    </div>
  );
}
