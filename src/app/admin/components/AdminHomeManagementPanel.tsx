"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";
import MediaField from "./MediaField";
import { IMAGE_SPECS, checkImageFile } from "@/lib/image-upload";
import ImageSpecHint from "@/components/ImageSpecHint";
import { HOME_SLOTS, type HomeSlotId } from "@/lib/home-slots";
import { DEFAULT_HERO_STATS, HERO_STAT_DEFAULT_LABEL_KEY, normalizeHeroStats, type HeroStatsConfig } from "@/lib/hero-stats";

const MAX_VIDEO_SIZE_MB = 20;
const MAX_BADGES = 6;

function scheduleLabel(startAt: string | null, endAt: string | null) {
  const now = new Date();
  const start = startAt ? new Date(startAt) : null;
  const end = endAt ? new Date(endAt) : null;
  if (!start && !end) return { text: "Always on", className: "text-[#1cac78]" };
  if (start && now < start) return { text: `Starts ${start.toLocaleDateString()}`, className: "text-amber-500" };
  if (end && now > end) return { text: `Expired ${end.toLocaleDateString()}`, className: "text-[#e22635]" };
  if (end) return { text: `Until ${end.toLocaleDateString()}`, className: "text-accent" };
  return { text: `From ${start!.toLocaleDateString()}`, className: "text-accent" };
}

function BadgeEditor({ badges, setBadges }: { badges: string[]; setBadges: (b: string[]) => void }) {
  const [input, setInput] = useState("");
  const add = () => {
    const v = input.trim();
    if (!v || badges.length >= MAX_BADGES || badges.includes(v)) return;
    setBadges([...badges, v]);
    setInput("");
  };
  return (
    <div>
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">
        Custom badges (optional, up to {MAX_BADGES} — e.g. &quot;Oscar Qualifying&quot;)
      </p>
      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
          placeholder="Type a badge label and press Add"
          disabled={badges.length >= MAX_BADGES}
          className="flex-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white disabled:opacity-50"
        />
        <button type="button" onClick={add} disabled={!input.trim() || badges.length >= MAX_BADGES} className="text-xs font-bold px-3 py-2 rounded-lg border border-primary/30 text-accent hover:bg-primary/10 transition-all disabled:opacity-40">
          Add
        </button>
      </div>
      {badges.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {badges.map((b) => (
            <span key={b} className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30">
              {b}
              <button type="button" onClick={() => setBadges(badges.filter((x) => x !== b))} className="hover:text-[#e22635]">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function ScheduleFields({
  startAt, setStartAt, endAt, setEndAt,
}: { startAt: string; setStartAt: (v: string) => void; endAt: string; setEndAt: (v: string) => void }) {
  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <div className="flex-1">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">Show from (optional)</p>
        <input type="date" value={startAt} onChange={(e) => setStartAt(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white" />
      </div>
      <div className="flex-1">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">Show until (optional)</p>
        <input type="date" value={endAt} onChange={(e) => setEndAt(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white" />
      </div>
    </div>
  );
}

type SlotRow = {
  id: string;
  startAt: string | null;
  endAt: string | null;
  festival?: { id: string; name: string; slug: string; logo: string | null; coverImage: string | null; visibility: string; organizer: { id: string; name: string } };
  project?: { id: string; title: string; slug: string; coverImage: string | null; visibility: string; creator: { id: string; name: string } };
};

type Candidate = {
  id: string;
  title?: string;
  name?: string;
  coverImage?: string | null;
  logo?: string | null;
  visibility: string;
  creator?: { id: string; name: string };
  organizer?: { id: string; name: string };
};

function SlotPicker({ slot }: { slot: HomeSlotId }) {
  const [max, setMax] = useState<number>(HOME_SLOTS[slot].max);
  const [capacity, setCapacity] = useState(String(max));
  const [access, setAccess] = useState({ edit: false, remove: false, configure: false });
  const [problem, setProblem] = useState("");
  const [notice, setNotice] = useState("");
  const config = { ...HOME_SLOTS[slot], max };
  const saveCapacity = async () => {
    setProblem("");
    setNotice("");
    setBusyId("capacity");
    try {
      const res = await fetch("/api/v1/admin/home/" + slot, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ capacity: Number(capacity) }),
      });
      const json = await res.json();
      if (!res.ok) return setProblem(json.error?.message ?? "Could not update capacity.");
      setMax(json.max);
      setNotice("Capacity updated.");
    } catch {
      setProblem("Could not update capacity. Please try again.");
    } finally {
      setBusyId(null);
    }
  };
  const kind = config.kind;
  const searcherLabel = kind === "project" ? "creator or project title" : "organizer or festival name";

  const [rows, setRows] = useState<SlotRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [showAdd, setShowAdd] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Candidate[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [addBusy, setAddBusy] = useState(false);
  const [addError, setAddError] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStart, setEditStart] = useState("");
  const [editEnd, setEditEnd] = useState("");

  const load = () => {
    setLoading(true);
    fetch(`/api/v1/admin/home/${slot}`)
      .then((r) => r.json())
      .then(json => {
        if (!Array.isArray(json.data)) throw new Error();
        setRows(json.data);
        setMax(json.max);
        setCapacity(String(json.max));
        setAccess({ edit: json.canEdit, remove: json.canDelete, configure: json.canConfigure });
        setProblem("");
      })
      .catch(() => {
        setProblem("Could not load this list.");
        setAccess({ edit: false, remove: false, configure: false });
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slot]);

  useEffect(() => {
    if (!showAdd) return;
    const t = setTimeout(() => {
      setSearching(true);
      setSearchError("");
      const params = new URLSearchParams({ q: query.trim() });
      fetch(`/api/v1/admin/home/${slot}/search?${params.toString()}`)
        .then(async (r) => {
          const json = await r.json().catch(() => null);
          if (!r.ok) throw new Error(json?.error?.message ?? "Search failed. Please try again.");
          setResults(json?.data ?? []);
        })
        .catch((err) => {
          setResults([]);
          setSearchError(err instanceof Error && err.message ? err.message : "Search failed. Please try again.");
        })
        .finally(() => setSearching(false));
    }, 250);
    return () => clearTimeout(t);
  }, [query, showAdd, slot]);

  const atCap = (rows?.length ?? 0) >= config.max;

  const openAdd = () => {
    setShowAdd(true);
    setQuery("");
    setResults([]);
    setAddError("");
  };

  const addCandidate = async (c: Candidate) => {
    setAddBusy(true);
    setAddError("");
    try {
      const res = await fetch(`/api/v1/admin/home/${slot}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(kind === "project" ? { projectId: c.id } : { festivalId: c.id }),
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
    try {
      const res = await fetch(`/api/v1/admin/home/${slot}/${rowId}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setRows((prev) => prev?.filter((r) => r.id !== rowId) ?? prev);
    } catch {
      setProblem("Could not remove the entry. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const move = async (index: number, dir: -1 | 1) => {
    if (!rows || busyId) return;
    const target = index + dir;
    if (target < 0 || target >= rows.length) return;
    const next = [...rows];
    [next[index], next[target]] = [next[target], next[index]];
    setBusyId("reorder");
    setProblem("");
    try {
      const response = await fetch("/api/v1/admin/home/" + slot + "/reorder", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: next.map(r => r.id) }),
      });
      if (!response.ok) throw new Error();
      setRows(next);
    } catch {
      setProblem("Could not reorder the list. Refresh and try again.");
    } finally {
      setBusyId(null);
    }
  };

  const startEdit = (row: SlotRow) => {
    setEditingId(row.id);
    setEditStart(row.startAt ? row.startAt.slice(0, 10) : "");
    setEditEnd(row.endAt ? row.endAt.slice(0, 10) : "");
  };

  const saveSchedule = async (rowId: string) => {
    setBusyId(rowId);
    try {
      const res = await fetch(`/api/v1/admin/home/${slot}/${rowId}`, {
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
        const json = await res.json();
        setProblem(json.error?.message ?? "Could not save the schedule.");
      }
    } catch {
      setProblem("Could not save the schedule. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {access.configure && (
        <form className="glass flex flex-wrap items-end gap-3 rounded-xl p-4" onSubmit={event => { event.preventDefault(); void saveCapacity(); }}>
          <label className="grid gap-1 text-sm font-semibold text-slate-800 dark:text-slate-100">
            Maximum selected entries
            <input type="number" min="1" step="1" required value={capacity}
              className="w-36 rounded-lg border border-slate-400 bg-white px-3 py-2 dark:bg-slate-900"
              onChange={event => { setCapacity(event.target.value); setNotice(""); }} />
          </label>
          <button disabled={!!busyId || Number(capacity) === max}
            className="rounded-lg bg-violet-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-60">Save capacity</button>
          {notice && <p role="status" className="text-sm text-emerald-800 dark:text-emerald-300">{notice}</p>}
        </form>
      )}
      {problem && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{problem}</p>}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            <span className="font-black text-slate-800 dark:text-white">{rows?.length ?? 0} of {config.max}</span> selected
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">{config.description} Order shown here is the order shown on the homepage. Use Schedule to set an optional visibility window — a scheduled item automatically takes over once its window opens, and drops out once it closes.</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          disabled={atCap || !access.edit || !!busyId}
          title={atCap ? `Remove one before adding another (max ${config.max}).` : undefined}
          className="text-xs font-bold px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary/90 transition-all disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
        >
          + Add {kind === "project" ? "Project" : "Festival"}
        </button>
      </div>

      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={3} /></div>
      ) : !rows || rows.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">Nothing added yet — this section won&apos;t show on the homepage until you add something.</div>
      ) : (
        <div className="space-y-2">
          {rows.map((row, i) => {
            const item = kind === "project" ? row.project! : row.festival!;
            const title = kind === "project" ? row.project!.title : row.festival!.name;
            const image = kind === "project" ? row.project!.coverImage : (row.festival!.logo || row.festival!.coverImage);
            const by = kind === "project" ? row.project!.creator.name : row.festival!.organizer.name;
            const sched = scheduleLabel(row.startAt, row.endAt);
            return (
              <div key={row.id} className="glass rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-4">
                  <span className="w-6 shrink-0 text-center text-xs font-black text-slate-400">{i + 1}</span>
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
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" aria-label="Move up" disabled={!access.edit || !!busyId || i === 0} onClick={() => move(i, -1)} className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40 hover:text-accent disabled:opacity-30 disabled:cursor-not-allowed transition-all flex items-center justify-center">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" /></svg>
                    </button>
                    <button type="button" aria-label="Move down" disabled={!access.edit || !!busyId || i === rows.length - 1} onClick={() => move(i, 1)} className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40 hover:text-accent disabled:opacity-30 disabled:cursor-not-allowed transition-all flex items-center justify-center">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                    </button>
                    <button type="button" disabled={!access.edit || !!busyId} onClick={() => startEdit(row)} className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40 hover:text-accent transition-all ml-1">
                      Schedule
                    </button>
                    <button
                      type="button"
                      disabled={!access.remove || !!busyId}
                      onClick={() => removeRow(row.id)}
                      className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-[#e22635]/30 text-[#e22635] hover:bg-[#e22635]/10 transition-all disabled:opacity-50"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                {editingId === row.id && (
                  <div className="flex flex-col sm:flex-row sm:items-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <ScheduleFields startAt={editStart} setStartAt={setEditStart} endAt={editEnd} setEndAt={setEditEnd} />
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => setEditingId(null)} className="text-[11px] font-bold px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">
                        Cancel
                      </button>
                      <button type="button" disabled={busyId === row.id} onClick={() => saveSchedule(row.id)} className="text-[11px] font-bold px-3 py-2 rounded-lg bg-primary text-white hover:bg-primary/90 transition-all disabled:opacity-50">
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

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="relative w-full max-w-lg max-h-[85vh] overflow-y-auto bg-white dark:bg-[#0a0a0a] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">Add to {config.label}</h3>
                <p className="text-xs text-slate-400 mt-0.5">Search by {searcherLabel}.</p>
              </div>
              <button type="button" onClick={() => setShowAdd(false)} className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search by ${searcherLabel}…`}
              className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
            />
            {addError && <p className="text-[11px] text-[#e22635]">{addError}</p>}
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {searching ? (
                <p className="text-xs text-slate-400 text-center py-4">Searching…</p>
              ) : searchError ? (
                <p role="alert" className="text-xs text-[#e22635] text-center py-4">{searchError}</p>
              ) : !query.trim() ? (
                <p className="text-xs text-slate-400 text-center py-4">Start typing to search.</p>
              ) : results.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">No matches.</p>
              ) : (
                results.map((c) => {
                  const title = kind === "project" ? c.title! : c.name!;
                  const image = kind === "project" ? c.coverImage : (c.logo || c.coverImage);
                  const by = kind === "project" ? c.creator!.name : c.organizer!.name;
                  return (
                    <button
                      type="button"
                      key={c.id}
                      disabled={addBusy}
                      onClick={() => addCandidate(c)}
                      className="w-full flex items-center gap-3 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-primary/40 hover:bg-primary/5 transition-all text-left disabled:opacity-50"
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
          </div>
        </div>
      )}
    </div>
  );
}

type SpotlightRow = {
  id: string;
  festivalId: string;
  festival: { id: string; name: string; slug: string; logo: string | null; coverImage: string | null };
  mediaType: "video" | "photo";
  videoUrl: string | null;
  photoUrl: string | null;
  descriptionOverride: string | null;
  badges: string[];
  isActive: boolean;
  startAt: string | null;
  endAt: string | null;
  createdAt: string;
};

function SpotlightManager() {
  const [rows, setRows] = useState<SpotlightRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Modal state — `modalRow` null+open means "adding new"; non-null means editing that row.
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<SpotlightRow | null>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Candidate[]>([]);
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<Candidate | null>(null);
  const [mediaType, setMediaType] = useState<"video" | "photo">("photo");
  const [videoUrl, setVideoUrl] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [videoError, setVideoError] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [description, setDescription] = useState("");
  const [badges, setBadges] = useState<string[]>([]);
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveError, setSaveError] = useState("");

  const load = () => {
    setLoading(true);
    fetch("/api/v1/admin/home/spotlight")
      .then((r) => r.json())
      .then((json) => setRows(json.data ?? []))
      .catch(() => setRows([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!modalOpen || editingRow || picked) return;
    const t = setTimeout(() => {
      setSearching(true);
      const params = new URLSearchParams({ q: query.trim() });
      fetch(`/api/v1/admin/home/spotlight/search?${params.toString()}`)
        .then((r) => r.json())
        .then((json) => setResults(json.data ?? []))
        .catch(() => setResults([]))
        .finally(() => setSearching(false));
    }, 250);
    return () => clearTimeout(t);
  }, [query, modalOpen, editingRow, picked]);

  const resetForm = () => {
    setQuery("");
    setResults([]);
    setPicked(null);
    setMediaType("photo");
    setVideoUrl("");
    setPhotoUrl("");
    setVideoError("");
    setPhotoError("");
    setDescription("");
    setBadges([]);
    setStartAt("");
    setEndAt("");
    setSaveError("");
  };

  const openAdd = () => {
    resetForm();
    setEditingRow(null);
    setModalOpen(true);
  };

  const openEdit = (row: SpotlightRow) => {
    resetForm();
    setEditingRow(row);
    setMediaType(row.mediaType);
    setVideoUrl(row.videoUrl ?? "");
    setPhotoUrl(row.photoUrl ?? "");
    setDescription(row.descriptionOverride ?? "");
    setBadges(row.badges ?? []);
    setStartAt(row.startAt ? row.startAt.slice(0, 10) : "");
    setEndAt(row.endAt ? row.endAt.slice(0, 10) : "");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingRow(null);
  };

  const save = async () => {
    if (!editingRow && !picked) return;
    if (mediaType === "video" && !videoUrl.trim()) {
      setSaveError("A video is required when media type is Video.");
      return;
    }
    setSaveBusy(true);
    setSaveError("");
    try {
      const body = {
        ...(editingRow ? {} : { festivalId: picked!.id }),
        mediaType,
        videoUrl: mediaType === "video" ? videoUrl.trim() : null,
        photoUrl: photoUrl.trim() || null,
        descriptionOverride: description.trim() || null,
        badges,
        startAt: startAt ? new Date(startAt).toISOString() : null,
        endAt: endAt ? new Date(endAt).toISOString() : null,
        ...(editingRow ? {} : { isActive: true }),
      };
      const res = await fetch(
        editingRow ? `/api/v1/admin/home/spotlight/${editingRow.id}` : "/api/v1/admin/home/spotlight",
        {
          method: editingRow ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setSaveError(json?.error?.message || "Failed to save. Please try again.");
        return;
      }
      closeModal();
      load();
    } finally {
      setSaveBusy(false);
    }
  };

  const activate = async (id: string) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/v1/admin/home/spotlight/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: true }),
      });
      if (res.ok) load();
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (id: string) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/v1/admin/home/spotlight/${id}`, { method: "DELETE" });
      if (res.ok) setRows((prev) => prev?.filter((r) => r.id !== id) ?? prev);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
          Only one spotlight is live at a time — pick which one with <span className="font-bold text-slate-700 dark:text-slate-300">Make Active</span>, or set a schedule so a queued one takes over automatically. Membership, accreditation, tags, deadline, event dates and awards count come straight from the festival&apos;s real data; you choose the media, optional description, and optional custom badges.
        </p>
        <button
          type="button"
          onClick={openAdd}
          className="text-xs font-bold px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary/90 transition-all shrink-0"
        >
          + Add Spotlight
        </button>
      </div>

      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={3} /></div>
      ) : !rows || rows.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No spotlight set up yet — the homepage section won&apos;t show until you add one.</div>
      ) : (
        <div className="space-y-2">
          {rows.map((row) => {
            const image = row.mediaType === "photo" ? (row.photoUrl || row.festival.coverImage || row.festival.logo) : (row.festival.coverImage || row.festival.logo);
            const sched = scheduleLabel(row.startAt, row.endAt);
            return (
              <div key={row.id} className="glass rounded-xl p-4 flex items-center gap-4 flex-wrap">
                {image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image} alt="" className="w-12 h-12 rounded-lg object-cover shrink-0 border border-slate-100 dark:border-slate-800" />
                ) : (
                  <div className="w-12 h-12 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-black text-slate-400 shrink-0">
                    {row.festival.name[0]?.toUpperCase() ?? "?"}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-black text-slate-800 dark:text-white truncate">{row.festival.name}</p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {row.mediaType === "video" ? "Video" : "Photo"}
                    {row.badges.length > 0 && <> &middot; {row.badges.length} badge{row.badges.length > 1 ? "s" : ""}</>}
                  </p>
                </div>
                <span className={`text-[11px] font-bold shrink-0 ${sched.className}`}>{sched.text}</span>
                {row.isActive ? (
                  <span className="text-[11px] font-bold px-3 py-1.5 rounded-lg bg-[#1cac78]/10 text-[#1cac78] shrink-0">Active</span>
                ) : (
                  <button
                    type="button"
                    disabled={busyId === row.id}
                    onClick={() => activate(row.id)}
                    className="text-[11px] font-bold px-3 py-1.5 rounded-lg border border-primary/30 text-accent hover:bg-primary/10 transition-all disabled:opacity-50 shrink-0"
                  >
                    Make Active
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openEdit(row)}
                  className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40 hover:text-accent transition-all shrink-0"
                >
                  Edit
                </button>
                <button
                  type="button"
                  disabled={busyId === row.id}
                  onClick={() => remove(row.id)}
                  className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-[#e22635]/30 text-[#e22635] hover:bg-[#e22635]/10 transition-all disabled:opacity-50 shrink-0"
                >
                  Remove
                </button>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="relative w-full max-w-lg max-h-[85vh] overflow-y-auto bg-white dark:bg-[#0a0a0a] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">{editingRow ? "Edit Festival Spotlight" : "Add Festival Spotlight"}</h3>
                <p className="text-xs text-slate-400 mt-0.5">{editingRow ? "Update the media, badges, or schedule." : "Pick a festival, then choose video or photo."}</p>
              </div>
              <button type="button" onClick={closeModal} className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            {!editingRow && !picked ? (
              <>
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by organizer or festival name…"
                  className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                />
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {searching ? (
                    <p className="text-xs text-slate-400 text-center py-4">Searching…</p>
                  ) : !query.trim() ? (
                    <p className="text-xs text-slate-400 text-center py-4">Start typing to search.</p>
                  ) : results.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-4">No matches.</p>
                  ) : (
                    results.map((c) => (
                      <button
                        type="button"
                        key={c.id}
                        onClick={() => setPicked(c)}
                        className="w-full flex items-center gap-3 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-primary/40 hover:bg-primary/5 transition-all text-left"
                      >
                        {c.logo || c.coverImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={(c.logo || c.coverImage) as string} alt="" className="w-9 h-9 rounded-lg object-cover shrink-0 border border-slate-100 dark:border-slate-800" />
                        ) : (
                          <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-black text-slate-400 shrink-0">?</div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 dark:text-white truncate">{c.name}</p>
                          <p className="text-[10px] text-slate-400 truncate">{c.organizer!.name} &middot; {c.visibility}</p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3 p-3 rounded-lg border border-primary/30 bg-primary/5">
                  {(() => {
                    const name = editingRow ? editingRow.festival.name : picked!.name!;
                    const img = editingRow ? (editingRow.festival.logo || editingRow.festival.coverImage) : (picked!.logo || picked!.coverImage);
                    return img ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={img as string} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-100 dark:border-slate-800" />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-black text-slate-400 shrink-0">{name[0]?.toUpperCase() ?? "?"}</div>
                    );
                  })()}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-black text-slate-800 dark:text-white truncate">{editingRow ? editingRow.festival.name : picked!.name}</p>
                    {!editingRow && <p className="text-[11px] text-slate-400 truncate">{picked!.organizer!.name}</p>}
                  </div>
                  {!editingRow && (
                    <button type="button" onClick={() => setPicked(null)} className="text-[11px] font-bold text-accent hover:underline shrink-0">Change</button>
                  )}
                </div>

                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1.5">Media type</p>
                  <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                    {(["photo", "video"] as const).map((m, i) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMediaType(m)}
                        className={`px-4 py-2 text-xs font-bold transition-all capitalize ${i > 0 ? "border-l border-slate-200 dark:border-slate-700" : ""} ${mediaType === m ? "bg-primary text-white" : "bg-white dark:bg-slate-900 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"}`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                {mediaType === "video" ? (
                  <MediaField
                    label="Video (required)"
                    value={videoUrl}
                    onChange={setVideoUrl}
                    accept="video/*"
                    maxSizeMB={MAX_VIDEO_SIZE_MB}
                    urlPlaceholder="https://youtube.com/watch?v=..."
                    error={videoError}
                    onError={setVideoError}
                  />
                ) : (
                  <MediaField
                    label="Photo (optional — defaults to the festival's own image)"
                    value={photoUrl}
                    onChange={setPhotoUrl}
                    accept="image/*"
                    imageSpec={IMAGE_SPECS.landscape}
                    urlPlaceholder="https://…"
                    error={photoError}
                    onError={setPhotoError}
                  />
                )}

                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">Description override (optional — defaults to the festival&apos;s own description)</p>
                  <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white resize-none" />
                </div>

                <BadgeEditor badges={badges} setBadges={setBadges} />

                <ScheduleFields startAt={startAt} setStartAt={setStartAt} endAt={endAt} setEndAt={setEndAt} />
                <p className="text-[10px] text-slate-400 -mt-2">Leave both blank to keep it available indefinitely (subject to Make Active).</p>

                {saveError && <p className="text-[11px] text-[#e22635]">{saveError}</p>}

                <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/60">
                  <button type="button" onClick={() => (editingRow ? closeModal() : setPicked(null))} disabled={saveBusy} className="btn-ghost text-xs px-4 py-2">
                    {editingRow ? "Cancel" : "Back"}
                  </button>
                  <button type="button" onClick={save} disabled={saveBusy} className="btn-red text-xs px-6 py-2.5 disabled:opacity-50">
                    {saveBusy ? "Saving…" : editingRow ? "Save Changes" : "Add & Make Active"}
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

type CarouselImageRow = { id: string; image: string; order: number };

// The rotating hero banner on the public /tickets page — same
// image-list + reorder pattern as the Brand Carousel admin panel, just
// scoped to its own table (BuyAndSellCarouselImage) since these are full
// hero photos, not small logos. Empty list = the page falls back to its
// default stock photos (see getBuyAndSellCarouselImages).
function BuyAndSellCarouselManager() {
  const [items, setItems] = useState<CarouselImageRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const load = () => {
    setLoading(true);
    fetch("/api/v1/admin/buy-and-sell-carousel")
      .then((r) => r.json())
      .then((json) => setItems(json.data ?? []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/set-state-in-effect

  const handleFile = (file: File | null) => {
    setUploadError("");
    if (!file) return;
    const sizeError = checkImageFile(file, IMAGE_SPECS.landscape);
    if (sizeError) {
      setUploadError(sizeError);
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      setUploading(true);
      try {
        const res = await fetch("/api/v1/admin/buy-and-sell-carousel", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ dataUrl: reader.result }),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error?.message ?? "Couldn't upload that image.");
        load();
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : "Couldn't upload that image.");
      } finally {
        setUploading(false);
      }
    };
    reader.onerror = () => {
      setUploadError("Couldn't read that file. Please try again.");
      setUploading(false);
    };
    reader.readAsDataURL(file);
  };

  const remove = async (id: string) => {
    if (!confirm("Remove this carousel image? This cannot be undone.")) return;
    setItems((prev) => prev?.filter((i) => i.id !== id) ?? null);
    await fetch(`/api/v1/admin/buy-and-sell-carousel/${id}`, { method: "DELETE" }).catch(() => {});
  };

  const move = async (index: number, direction: -1 | 1) => {
    const list = items ?? [];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= list.length) return;
    const a = list[index];
    const b = list[targetIndex];
    const reordered = [...list];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    setItems(reordered);
    await Promise.all([
      fetch(`/api/v1/admin/buy-and-sell-carousel/${a.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order: b.order }),
      }),
      fetch(`/api/v1/admin/buy-and-sell-carousel/${b.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order: a.order }),
      }),
    ]).catch(() => {});
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
          The rotating hero banner images on the public /tickets page. Leave empty to use the default stock photos.
        </p>
        <ImageSpecHint spec={IMAGE_SPECS.landscape} className="text-[11px] text-slate-400 w-full order-last" />
        <div className="flex items-center gap-2">
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
            disabled={uploading}
            className="hidden"
            id="bns-carousel-upload"
          />
          <label
            htmlFor="bns-carousel-upload"
            className={`px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all cursor-pointer ${uploading ? "opacity-60 pointer-events-none" : ""}`}
          >
            {uploading ? "Uploading…" : "+ Upload Image"}
          </label>
        </div>
      </div>
      {uploadError && <p className="text-xs font-semibold text-red-500">{uploadError}</p>}

      {loading ? (
        <SkeletonList rows={4} />
      ) : (
        <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 divide-y divide-slate-100 dark:divide-slate-800/60">
          {(items ?? []).map((p, index) => (
            <div key={p.id} className="flex items-center gap-4 p-4 flex-wrap">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.image} alt="Carousel slide" className="w-20 h-14 rounded-lg object-cover bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0" />
              <p className="flex-1 min-w-[160px] text-xs text-slate-500 dark:text-slate-400 truncate font-mono">{p.image}</p>
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => move(index, -1)} disabled={index === 0} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30" aria-label="Move up">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" /></svg>
                </button>
                <button onClick={() => move(index, 1)} disabled={index === (items?.length ?? 0) - 1} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30" aria-label="Move down">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                </button>
              </div>
              <button onClick={() => remove(p.id)} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-red-500 border border-red-200 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all">
                Delete
              </button>
            </div>
          ))}
          {!items?.length && <p className="p-6 text-sm text-slate-400 text-center">No custom images yet — the page is showing the default stock photos.</p>}
        </div>
      )}
    </div>
  );
}

// Plain-English names for the three fixed stats; the label field below overrides
// the (translated) default shown on the public hero.
const HERO_STAT_NAMES: Record<string, string> = {
  events: "Stat 1 — Global Events",
  creators: "Stat 2 — Active Creators",
  awards: "Stat 3 — Award Bodies",
};
const HERO_STAT_DEFAULT_LABELS: Record<string, string> = {
  [HERO_STAT_DEFAULT_LABEL_KEY.events]: "Global Events",
  [HERO_STAT_DEFAULT_LABEL_KEY.creators]: "Active Creators",
  [HERO_STAT_DEFAULT_LABEL_KEY.awards]: "Award Bodies",
};

function ToggleSwitch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative w-10 h-6 rounded-full transition-colors shrink-0 ${on ? "bg-[#1cac78]" : "bg-slate-300 dark:bg-slate-700"}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-4" : ""}`} />
    </button>
  );
}

type ProjectsVisibility = {
  showProjectsNavLink: boolean;
  showProjectsHomeSection: boolean;
  organizerNavProjectsSlot: "festivals" | "projects";
};

function ProjectsVisibilityManager() {
  const [cfg, setCfg] = useState<ProjectsVisibility | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/v1/admin/projects-visibility")
      .then((r) => r.json())
      .then((json) => setCfg(json.data ?? null))
      .catch(() => setError("Could not load settings."));
  }, []);

  const update = async (patch: Partial<ProjectsVisibility>) => {
    if (!cfg || saving) return;
    const prev = cfg;
    setCfg({ ...cfg, ...patch });
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/admin/projects-visibility", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const json = await res.json();
      if (!res.ok) throw new Error();
      setCfg(json.data);
    } catch {
      setCfg(prev);
      setError("Could not save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 p-5 space-y-4">
      <div>
        <h2 className="text-sm font-black text-slate-900 dark:text-white">Projects visibility</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Turn the Projects navbar link and the homepage Projects section on or off independently.</p>
      </div>
      {!cfg ? (
        <p className="text-xs text-slate-400">{error ?? "Loading…"}</p>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Navbar &ldquo;Projects&rdquo; link</span>
            <ToggleSwitch on={cfg.showProjectsNavLink} onChange={(v) => update({ showProjectsNavLink: v })} label="Navbar Projects link" />
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Homepage &ldquo;Projects&rdquo; section</span>
            <ToggleSwitch on={cfg.showProjectsHomeSection} onChange={(v) => update({ showProjectsHomeSection: v })} label="Homepage Projects section" />
          </div>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block">Organizer navbar shows</span>
              <span className="text-[11px] text-slate-400">The link organizers see in the Projects slot.</span>
            </div>
            <div className="flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
              {(["festivals", "projects"] as const).map((v, i) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => update({ organizerNavProjectsSlot: v })}
                  className={`px-4 py-2 text-xs font-bold capitalize ${i > 0 ? "border-l border-slate-200 dark:border-slate-700" : ""} ${cfg.organizerNavProjectsSlot === v ? "bg-primary text-white" : "bg-white dark:bg-slate-900 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"}`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
          {error && <p className="text-xs text-[#e22635]">{error}</p>}
        </div>
      )}
    </div>
  );
}

function HeroStatsManager() {
  const [config, setConfig] = useState<HeroStatsConfig>(DEFAULT_HERO_STATS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/v1/admin/home/hero-stats")
      .then((r) => r.json())
      .then((json) => { if (!cancelled) setConfig(normalizeHeroStats(json?.data)); })
      .catch(() => { if (!cancelled) setMessage({ kind: "error", text: "Could not load the current settings." }); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  const setItem = (key: string, patch: Partial<HeroStatsConfig["items"][number]>) => {
    setMessage(null);
    setConfig((c) => ({ ...c, items: c.items.map((i) => (i.key === key ? { ...i, ...patch } : i)) }));
  };

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/v1/admin/home/hero-stats", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setConfig(normalizeHeroStats(json?.data));
        setMessage({ kind: "ok", text: "Saved. The homepage hero now shows these stats." });
      } else {
        setMessage({ kind: "error", text: json?.error?.message ?? "Something went wrong." });
      }
    } catch {
      setMessage({ kind: "error", text: "Something went wrong." });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="glass rounded-lg p-6"><SkeletonList rows={3} /></div>;

  const inputCls = "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-white";

  return (
    <div className="glass rounded-lg p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-base font-black text-slate-900 dark:text-white">Hero Stats</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            The figures under the homepage hero buttons (e.g. 12,000+ Global Events). Edit the numbers and labels, or hide any of them.
          </p>
        </div>
        <label className="flex items-center gap-2.5 text-xs font-bold text-slate-700 dark:text-slate-200">
          Show stats on homepage
          <ToggleSwitch on={config.visible} onChange={(v) => { setMessage(null); setConfig((c) => ({ ...c, visible: v })); }} label="Show stats on homepage" />
        </label>
      </div>

      <div className={`space-y-3 ${config.visible ? "" : "opacity-50"}`}>
        {config.items.map((item) => (
          <div key={item.key} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_1.4fr_auto] gap-3 items-end p-4 rounded-lg border border-slate-100 dark:border-slate-800/60">
            <p className="sm:col-span-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">{HERO_STAT_NAMES[item.key]}</p>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Number</label>
              <input className={inputCls} value={item.value} maxLength={20} onChange={(e) => setItem(item.key, { value: e.target.value })} placeholder="e.g. 12,000+" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-bold text-slate-500 mb-1">Label (leave blank for the default, translated)</label>
              <input
                className={inputCls}
                value={item.label}
                maxLength={40}
                onChange={(e) => setItem(item.key, { label: e.target.value })}
                placeholder={HERO_STAT_DEFAULT_LABELS[HERO_STAT_DEFAULT_LABEL_KEY[item.key]]}
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 pb-1.5">
              Visible
              <ToggleSwitch on={item.visible} onChange={(v) => setItem(item.key, { visible: v })} label={`Show ${HERO_STAT_NAMES[item.key]}`} />
            </label>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <button
          type="button"
          onClick={save}
          disabled={saving || config.items.some((i) => !i.value.trim())}
          className="bg-primary hover:bg-primary/90 text-white rounded-lg px-5 py-2 text-xs font-bold transition-colors disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
        <button type="button" onClick={() => { setMessage(null); setConfig(DEFAULT_HERO_STATS); }} className="btn-ghost px-4 py-2 text-xs font-bold">
          Reset to defaults
        </button>
        {message && (
          <span className={`text-xs font-bold ${message.kind === "ok" ? "text-[#1cac78]" : "text-[#e22635]"}`}>{message.text}</span>
        )}
      </div>
      <p className="text-[10px] text-slate-400">Reset only fills the form with the defaults — click Save changes to apply it.</p>
    </div>
  );
}

const TABS: { id: HomeSlotId | "spotlight" | "buy-and-sell-carousel" | "hero-stats"; label: string }[] = [
  { id: "hero", label: HOME_SLOTS.hero.label },
  { id: "hero-stats", label: "Hero Stats" },
  { id: "showcase-new", label: HOME_SLOTS["showcase-new"].label },
  { id: "showcase-upcoming", label: HOME_SLOTS["showcase-upcoming"].label },
  { id: "spotlight", label: "Festival Spotlight" },
  { id: "projects", label: HOME_SLOTS.projects.label },
  { id: "gallery", label: HOME_SLOTS.gallery.label },
  { id: "buy-and-sell-carousel", label: "Buy & Sell Carousel" },
];

export default function AdminHomeManagementPanel() {
  const [tab, setTab] = useState<HomeSlotId | "spotlight" | "buy-and-sell-carousel" | "hero-stats">("hero");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Homepage Content</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Full control over what shows on the public homepage — hero cards, the festival showcase, the video/photo spotlight, the creator submissions grid, and the logo gallery.
        </p>
      </div>

      <ProjectsVisibilityManager />

      <div className="flex flex-wrap rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden w-fit">
        {TABS.map((t, i) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-xs font-bold transition-all whitespace-nowrap ${i > 0 ? "border-l border-slate-200 dark:border-slate-700" : ""} ${tab === t.id
              ? "bg-primary text-white"
              : "bg-white dark:bg-slate-900 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "hero-stats" ? (
        <HeroStatsManager key="hero-stats" />
      ) : tab === "spotlight" ? (
        <SpotlightManager key="spotlight" />
      ) : tab === "buy-and-sell-carousel" ? (
        <BuyAndSellCarouselManager key="buy-and-sell-carousel" />
      ) : (
        <SlotPicker key={tab} slot={tab} />
      )}
    </div>
  );
}
