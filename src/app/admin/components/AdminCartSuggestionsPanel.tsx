"use client";

import { useEffect, useMemo, useState } from "react";
import { SkeletonList } from "./Skeleton";

type Festival = { id: string; name: string; slug: string; coverImage: string | null; acceptSubmissions: boolean };
type Config = { enabled: boolean; mode: "auto" | "manual"; limit: number; festivalIds: string[] };

const inputCls =
  "bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";

// Admin → Cart Suggestions: manages the "Festivals you may like" strip shown
// under the cart — switch it off, let it pick the newest open festivals
// (automatic), or hand-pick exactly which festivals appear and in what order.
export default function AdminCartSuggestionsPanel() {
  const [festivals, setFestivals] = useState<Festival[]>([]);
  const [saved, setSaved] = useState<Config | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [mode, setMode] = useState<"auto" | "manual">("auto");
  const [limit, setLimit] = useState("4");
  const [ids, setIds] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState(false);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/admin/cart-suggestions")
      .then((r) => r.json().catch(() => null).then((j) => ({ ok: r.ok, j })))
      .then(({ ok, j }) => {
        if (!ok || !j?.data) {
          setSaved(null);
          setLoadError(j?.error?.message ?? "Could not load cart suggestions.");
          return;
        }
        const c: Config = j.data.config;
        setFestivals(j.data.festivals);
        setSaved(c);
        setEnabled(c.enabled);
        setMode(c.mode);
        setLimit(String(c.limit));
        setIds(c.festivalIds);
      })
      .catch(() => {
        setSaved(null);
        setLoadError("Could not load cart suggestions.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, []);

  const byId = useMemo(() => new Map(festivals.map((f) => [f.id, f])), [festivals]);
  const selected = ids.map((id) => byId.get(id)).filter((f): f is Festival => !!f);
  const available = festivals.filter(
    (f) => !ids.includes(f.id) && f.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  const limitNum = Number(limit);
  const dirty =
    !!saved &&
    (enabled !== saved.enabled ||
      mode !== saved.mode ||
      limitNum !== saved.limit ||
      ids.length !== saved.festivalIds.length ||
      ids.some((id, i) => id !== saved.festivalIds[i]));

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    const next = [...ids];
    [next[i], next[j]] = [next[j], next[i]];
    setIds(next);
  };

  const handleSave = async () => {
    if (!Number.isInteger(limitNum) || limitNum < 1 || limitNum > 12) {
      setError("Show between 1 and 12 festivals.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/v1/admin/cart-suggestions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled, mode, limit: limitNum, festivalIds: ids }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setSaved(json.data);
        setIds(json.data.festivalIds);
        setFlash(true);
        setTimeout(() => setFlash(false), 1500);
      } else {
        setError(json?.error?.message ?? "Something went wrong.");
      }
    } catch {
      setError("Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-base font-black text-slate-900 dark:text-white">Cart Suggestions</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Controls the &quot;Festivals you may like&quot; strip creators see under their cart. A festival only shows while it is
          accepting submissions, and one already in the creator&apos;s cart is skipped.
        </p>
      </div>

      {loading ? (
        <SkeletonList rows={4} />
      ) : loadError || !saved ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3 max-w-3xl">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Could not load cart suggestions."}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : (
        <div className="flex flex-col gap-5 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40 max-w-3xl">
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <span>
              <span className="block text-sm font-bold text-slate-800 dark:text-slate-100">Show suggestions in the cart</span>
              <span className="block text-xs text-slate-400">Turn off to hide the whole strip.</span>
            </span>
            <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="w-4 h-4 accent-primary" />
          </label>

          <div className={enabled ? "space-y-5" : "space-y-5 opacity-50 pointer-events-none"}>
            <div>
              <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">Which festivals</p>
              <div className="grid sm:grid-cols-2 gap-2">
                {([
                  { id: "auto" as const, title: "Automatic", desc: "The newest festivals open for submissions." },
                  { id: "manual" as const, title: "Manual", desc: "Only the festivals I choose below, in my order." },
                ]).map((o) => (
                  <label
                    key={o.id}
                    className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-all ${
                      mode === o.id ? "border-primary/50 bg-primary/5" : "border-slate-200 dark:border-slate-700 hover:border-primary/30"
                    }`}
                  >
                    <input type="radio" name="cartMode" checked={mode === o.id} onChange={() => setMode(o.id)} className="mt-1 accent-primary" />
                    <span>
                      <span className="block text-sm font-bold text-slate-800 dark:text-slate-100">{o.title}</span>
                      <span className="block text-xs text-slate-400">{o.desc}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wide">How many to show</label>
              <input type="number" min="1" max="12" className={`${inputCls} w-24`} value={limit} onChange={(e) => setLimit(e.target.value)} />
            </div>

            {mode === "manual" && (
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">
                    Shown in the cart ({selected.length})
                  </p>
                  <div className="space-y-1.5">
                    {selected.length === 0 && (
                      <p className="text-xs text-slate-400 p-3 rounded-lg border border-dashed border-slate-200 dark:border-slate-700">
                        No festivals picked yet — the strip stays empty until you add some.
                      </p>
                    )}
                    {selected.map((f, i) => (
                      <div key={f.id} className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                        <span className="w-5 text-center text-[10px] font-black text-slate-400">{i + 1}</span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{f.name}</p>
                          {!f.acceptSubmissions && <p className="text-[10px] text-amber-500 font-semibold">Not accepting submissions — hidden in the cart</p>}
                        </div>
                        <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="px-1.5 text-slate-400 hover:text-accent disabled:opacity-30" aria-label="Move up">↑</button>
                        <button type="button" onClick={() => move(i, 1)} disabled={i === selected.length - 1} className="px-1.5 text-slate-400 hover:text-accent disabled:opacity-30" aria-label="Move down">↓</button>
                        <button type="button" onClick={() => setIds(ids.filter((x) => x !== f.id))} className="px-1.5 text-slate-400 hover:text-red-500" aria-label="Remove">✕</button>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">Add a festival</p>
                  <input className={`${inputCls} w-full mb-2`} placeholder="Search festivals…" value={search} onChange={(e) => setSearch(e.target.value)} />
                  <div className="space-y-1.5 max-h-72 overflow-y-auto">
                    {available.length === 0 && <p className="text-xs text-slate-400 p-2">No festivals found.</p>}
                    {available.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setIds([...ids, f.id])}
                        className="w-full flex items-center justify-between gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-primary/40 text-left transition-all"
                      >
                        <span className="min-w-0">
                          <span className="block text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{f.name}</span>
                          {!f.acceptSubmissions && <span className="block text-[10px] text-amber-500 font-semibold">Not accepting submissions</span>}
                        </span>
                        <span className="text-accent text-xs font-bold shrink-0">+ Add</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleSave}
              disabled={saving || !dirty}
              className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-50"
            >
              {saving ? "Saving…" : flash ? "Saved" : "Save"}
            </button>
            {error && <p className="text-xs text-red-500">{error}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
