"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";
import { scheduleStatus, ScheduleEditor, ImageEditor } from "./sponsorshipEditorsShared";
import { isValidCtaUrl } from "@/lib/cta-url";

export type Dashboard = "creator" | "organizer";
type EntityType = "project" | "festival";

type SearchResult = { id: string; title: string; image: string | null; ownerName: string };

type BannerRow = {
  id: string;
  entityId: string | null;
  entityType: EntityType;
  entityTitle: string;
  entityImage: string | null;
  ownerName: string;
  imageOverride: string | null;
  badgeText: string;
  title: string;
  subtitle: string | null;
  metaText: string | null;
  metaHighlight: string | null;
  ctaText: string;
  ctaUrl: string | null;
  startAt: string | null;
  endAt: string | null;
  sortOrder: number;
};

type TextDraft = { badgeText: string; title: string; subtitle: string; metaText: string; metaHighlight: string; ctaText: string; ctaUrl: string };

function draftFromRow(row: BannerRow): TextDraft {
  return {
    badgeText: row.badgeText,
    title: row.title,
    subtitle: row.subtitle ?? "",
    metaText: row.metaText ?? "",
    metaHighlight: row.metaHighlight ?? "",
    ctaText: row.ctaText,
    ctaUrl: row.ctaUrl ?? "",
  };
}

function TextEditor({ row, busy, onSave }: { row: BannerRow; busy: boolean; onSave: (draft: TextDraft) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<TextDraft>(() => draftFromRow(row));
  const urlInvalid = !isValidCtaUrl(draft.ctaUrl);

  const field = (label: string, key: keyof TextDraft, placeholder?: string) => (
    <div>
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">{label}</p>
      <input
        type="text"
        value={draft[key]}
        onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
        placeholder={placeholder}
        className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-white placeholder:text-slate-400"
      />
    </div>
  );

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        disabled={busy}
        onClick={() => { setDraft(draftFromRow(row)); setOpen((v) => !v); }}
        className="text-[11px] font-bold px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary/40 hover:text-accent transition-all disabled:opacity-50"
      >
        Edit Text
      </button>
      {open && (
        <div className="absolute top-full right-0 mt-1 p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg flex flex-col gap-2 w-80 z-30">
          {field("Badge", "badgeText", "Featured Promotion")}
          {field("Title", "title")}
          {field("Subtitle", "subtitle")}
          <div className="grid grid-cols-2 gap-2">
            {field("Meta text", "metaText", "Deadline: Sep 30, 2026")}
            {field("Meta highlight", "metaHighlight", "BOZ Pro Priority")}
          </div>
          <div className="border-t border-slate-100 dark:border-slate-800 pt-2 space-y-2">
            {field("Button text (optional)", "ctaText", row.entityType === "project" ? "View Project" : "View Festival")}
            {field("Button link (optional)", "ctaUrl", "/tickets or https://example.com")}
            {urlInvalid ? (
              <p className="text-[10px] font-bold text-[#e22635]">Use a site path starting with / or a full https:// link.</p>
            ) : (
              <p className="text-[10px] text-slate-400 leading-snug">
                Leave the button text empty to hide the button. Leave the link empty to open the linked {row.entityType} page.
              </p>
            )}
          </div>
          <div className="flex items-center justify-end gap-2 pt-1">
            <button type="button" onClick={() => setOpen(false)} className="text-[11px] font-bold px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800">
              Cancel
            </button>
            <button
              type="button"
              disabled={busy || !draft.title.trim() || urlInvalid}
              onClick={() => { onSave(draft); setOpen(false); }}
              className="text-[11px] font-bold px-3 py-1 rounded-lg bg-primary text-white hover:bg-primary/90 disabled:opacity-50"
            >
              Save
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Used as the "Promo Banner" subcategory inside AdminFeaturedContentPanel
// ("Dashboard Features"), nested under its Creator/Organizer top-level tabs —
// mirrors AdminSponsorshipsPanel's category/subcategory shape. Each
// dashboard only ever promotes the OTHER role's content — the creator
// dashboard promotes festivals (to submit to), the organizer dashboard
// promotes projects (to scout) — so entityType is fixed by `dashboard`, not
// admin-selectable.
export function BannerList({ dashboard }: { dashboard: Dashboard }) {
  const entityType: EntityType = dashboard === "creator" ? "festival" : "project";
  const [rows, setRows] = useState<BannerRow[] | null>(null);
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
    fetch(`/api/v1/admin/dashboard-banners?dashboard=${dashboard}`)
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setRows(null);
          setLoadError(json?.error?.message ?? "Could not load dashboard banners.");
          return;
        }
        setRows(json.data);
      })
      .catch(() => {
        setRows(null);
        setLoadError("Could not load dashboard banners.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dashboard]);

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
      const res = await fetch("/api/v1/admin/dashboard-banners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dashboard, entityType, entityId }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setQuery("");
        setResults(null);
        load();
      } else {
        setActionError(json?.error?.message ?? "Could not add banner.");
      }
    } catch {
      setActionError("Could not add banner.");
    } finally {
      setBusyId(null);
    }
  };

  const patch = async (id: string, body: Record<string, unknown>) => {
    setBusyId(id);
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/dashboard-banners/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) load();
      else setActionError(json?.error?.message ?? "Could not update banner.");
    } catch {
      setActionError("Could not update banner.");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (id: string) => {
    setBusyId(id);
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/dashboard-banners/${id}`, { method: "DELETE" });
      const json = await res.json().catch(() => null);
      if (res.ok) load();
      else setActionError(json?.error?.message ?? "Could not remove banner.");
    } catch {
      setActionError("Could not remove banner.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="glass rounded-lg p-4 space-y-3">
        <div className="relative">
          <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${entityType}s by title or ${entityType === "project" ? "creator" : "organizer"} name…`}
            className="w-full pl-10 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
          />
        </div>
        {query.trim() && (
          <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-1.5 max-h-72 overflow-y-auto">
            {searching ? (
              <p className="text-xs text-slate-400 text-center py-2">Searching…</p>
            ) : searchError ? (
              <p className="text-xs text-red-600 dark:text-red-400 text-center py-2">{searchError}</p>
            ) : !results?.length ? (
              <p className="text-xs text-slate-400 text-center py-2">No {entityType}s found for &quot;{query.trim()}&quot;.</p>
            ) : (
              results.map((r) => (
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
                    <p className="text-[10px] text-slate-400 truncate">{r.ownerName}</p>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() => add(r.id)}
                    className="shrink-0 text-[11px] font-bold px-3 py-1.5 rounded-lg bg-primary text-white hover:bg-primary/90 transition-all disabled:opacity-40"
                  >
                    Add
                  </button>
                </div>
              ))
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
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No banners yet — search above to add one.</div>
      ) : (
        <div className="space-y-2">
          {rows.map((row) => (
            <div key={row.id} className="glass rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-4 flex-wrap">
                {row.entityImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={row.entityImage} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-100 dark:border-slate-800" />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-black text-slate-400 shrink-0">
                    {row.entityTitle[0]?.toUpperCase() ?? "?"}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-black text-slate-800 dark:text-white truncate flex items-center gap-2">
                    <span className="truncate">{row.title}</span>
                    <span className={`text-[11px] font-bold shrink-0 ${scheduleStatus(row).className}`}>{scheduleStatus(row).text}</span>
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">Linked to {row.entityType}: {row.entityTitle} · {row.ownerName}</p>
                </div>

                <TextEditor row={row} busy={busyId === row.id} onSave={(draft) => patch(row.id, draft)} />
                <ImageEditor
                  row={row}
                  busy={busyId === row.id}
                  onSet={(imageOverride) => patch(row.id, { imageOverride })}
                  onClear={() => patch(row.id, { imageOverride: null })}
                />
                <ScheduleEditor
                  row={row}
                  busy={busyId === row.id}
                  onSet={(startAt, endAt) => patch(row.id, { startAt, endAt })}
                  onClearSchedule={() => patch(row.id, { startAt: null, endAt: null })}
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
              <p className="text-[11px] text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-2">
                {row.subtitle && <span>{row.subtitle}</span>}
                {(row.metaText || row.metaHighlight) && (
                  <span className="block">
                    {row.metaText}{row.metaText && row.metaHighlight && " · "}{row.metaHighlight}
                  </span>
                )}
                <span className="block">
                  {row.ctaText.trim()
                    ? <>Button: &quot;{row.ctaText}&quot; → {row.ctaUrl || `${row.entityType} page`}</>
                    : "No button"}
                </span>
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
