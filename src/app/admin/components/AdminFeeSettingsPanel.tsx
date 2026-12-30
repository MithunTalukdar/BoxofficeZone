"use client";

import { useEffect, useMemo, useState } from "react";
import { SkeletonList } from "./Skeleton";

export type FeeConfig = {
  // Copy
  heading: string;
  intro: string;
  perPlanHeading: string;
  perPlanNote: string;
  standardNote: string;
  perOrgHeading: string;
  overrideBlockedNote: string;
  // Endpoints
  feeEndpoint: string;
  overridesEndpoint: string;
};

type FeeDefaults = { standardPct: number; proPct: number; premiumPct: number };
type OrganizerRow = {
  id: string;
  name: string;
  email: string;
  tier: "free" | "pro" | "premium";
  overridePct: number | null;
  tierDefaultPct: number;
  effectivePct: number;
};

const inputCls =
  "w-24 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";
const labelCls = "block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wide";
const TIER_LABEL: Record<OrganizerRow["tier"], string> = { free: "Standard", pro: "Pro", premium: "Premium" };

function DefaultsSection({
  value,
  note,
  standardNote,
  endpoint,
  onSaved,
}: {
  value: FeeDefaults;
  note: string;
  standardNote: string;
  endpoint: string;
  onSaved: (v: FeeDefaults) => void;
}) {
  const [pro, setPro] = useState(String(value.proPct));
  const [premium, setPremium] = useState(String(value.premiumPct));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const dirty = Number(pro) !== value.proPct || Number(premium) !== value.premiumPct;

  const handleSave = async () => {
    const p = Number(pro);
    const pm = Number(premium);
    if (![p, pm].every((n) => Number.isFinite(n) && n >= 0 && n <= 100)) {
      setError("Enter percentages between 0 and 100.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch(endpoint, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proPct: p, premiumPct: pm }),
      });
      if (res.ok) {
        onSaved({ standardPct: 0, proPct: p, premiumPct: pm });
        setSaved(true);
        setTimeout(() => setSaved(false), 1500);
      } else {
        const json = await res.json().catch(() => null);
        setError(json?.error?.message ?? "Something went wrong.");
      }
    } catch {
      setError("Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40">
      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className={labelCls}>Standard</label>
          <p className="text-sm font-black text-slate-800 dark:text-white py-2">Free</p>
          <p className="text-[11px] text-slate-400">{standardNote}</p>
        </div>
        <div>
          <label className={labelCls}>Pro (%)</label>
          <input type="number" min="0" max="100" step="0.5" className={inputCls} value={pro} onChange={(e) => setPro(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Premium (%)</label>
          <input type="number" min="0" max="100" step="0.5" className={inputCls} value={premium} onChange={(e) => setPremium(e.target.value)} />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <button
          onClick={handleSave}
          disabled={saving || !dirty}
          className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-50"
        >
          {saving ? "Saving…" : saved ? "Saved" : "Save"}
        </button>
        <p className="text-[11px] text-slate-400">{note}</p>
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

// Parent keys this by `${row.id}:${row.overridePct}` so a saved change
// remounts it with a fresh input value — no prop-sync effect needed.
function OverrideRow({ row, blockedNote, onChange }: { row: OrganizerRow; blockedNote: string; onChange: (pct: number | null) => Promise<void> }) {
  const [pct, setPct] = useState(row.overridePct != null ? String(row.overridePct) : "");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const dirty = (pct === "" ? null : Number(pct)) !== row.overridePct;

  const save = async (value: number | null) => {
    if (value != null && (!Number.isFinite(value) || value < 0 || value > 100)) {
      setError("0–100 only.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onChange(value);
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch {
      setError("Failed to save.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40">
      <div className="min-w-[180px] flex-1">
        <p className="text-sm font-bold text-slate-800 dark:text-white">{row.name}</p>
        <p className="text-[11px] text-slate-400">{row.email}</p>
      </div>
      <span className="text-[10px] font-black uppercase tracking-wide px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
        {TIER_LABEL[row.tier]} · default {row.tier === "free" ? "Free" : `${row.tierDefaultPct}%`}
      </span>
      <div>
        <label className={labelCls}>Custom %</label>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min="0"
            max="100"
            step="0.5"
            placeholder="—"
            className={inputCls}
            value={pct}
            onChange={(e) => setPct(e.target.value)}
            disabled={row.tier === "free"}
          />
          <button
            onClick={() => save(pct === "" ? null : Number(pct))}
            disabled={busy || !dirty || row.tier === "free"}
            className="px-3 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-40"
          >
            {busy ? "…" : saved ? "Saved" : "Save"}
          </button>
          {row.overridePct != null && (
            <button
              onClick={() => save(null)}
              disabled={busy}
              className="px-3 py-2 rounded-lg text-xs font-bold text-slate-500 border border-slate-200 dark:border-slate-700 hover:text-red-500 hover:border-red-300 transition-all disabled:opacity-40"
            >
              Clear
            </button>
          )}
        </div>
      </div>
      <span className="text-xs font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
        Effective: {row.tier === "free" ? "Free" : `${row.effectivePct}%`}
      </span>
      {row.tier === "free" && <span className="text-[11px] text-amber-500 w-full">{blockedNote}</span>}
      {error && <span className="text-[11px] text-red-500 w-full">{error}</span>}
    </div>
  );
}

export default function AdminFeeSettingsPanel({ config }: { config: FeeConfig }) {
  const [defaults, setDefaults] = useState<FeeDefaults | null>(null);
  const [overrides, setOverrides] = useState<OrganizerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState<OrganizerRow[] | null>(null);
  const [searching, setSearching] = useState(false);

  const load = () => {
    setLoading(true);
    setLoadError("");
    Promise.all([
      fetch(config.feeEndpoint).then((r) => (r.ok ? r.json() : null)),
      fetch(config.overridesEndpoint).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([feeJson, overrideJson]) => {
        if (!feeJson?.data) {
          setLoadError("Could not load fee settings. Please retry.");
          return;
        }
        setDefaults(feeJson.data);
        setOverrides(overrideJson?.data ?? []);
      })
      .catch(() => setLoadError("Could not load fee settings. Please retry."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.feeEndpoint, config.overridesEndpoint]);

  useEffect(() => {
    const q = search.trim();
    const handle = setTimeout(() => {
      if (!q) {
        setSearchResults(null);
        setSearching(false);
        return;
      }
      setSearching(true);
      fetch(`${config.overridesEndpoint}?q=${encodeURIComponent(q)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => setSearchResults(j?.data ?? []))
        .finally(() => setSearching(false));
    }, 300);
    return () => clearTimeout(handle);
  }, [search, config.overridesEndpoint]);

  const setOverride = async (userId: string, pct: number | null) => {
    const res = await fetch(config.overridesEndpoint, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, pct }),
    });
    if (!res.ok) throw new Error("save failed");
    load();
    if (search.trim()) {
      const j = await fetch(`${config.overridesEndpoint}?q=${encodeURIComponent(search.trim())}`).then((r) => r.json()).catch(() => null);
      setSearchResults(j?.data ?? []);
    }
  };

  const activeOverrides = useMemo(() => overrides.filter((o) => o.overridePct != null), [overrides]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-black text-slate-900 dark:text-white">{config.heading}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{config.intro}</p>
      </div>

      {loading ? (
        <SkeletonList rows={5} />
      ) : loadError || !defaults ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Fee settings unavailable."}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="text-base font-black text-slate-900 dark:text-white">{config.perPlanHeading}</h2>
            <DefaultsSection
              value={defaults}
              note={config.perPlanNote}
              standardNote={config.standardNote}
              endpoint={config.feeEndpoint}
              onSaved={setDefaults}
            />
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-black text-slate-900 dark:text-white">{config.perOrgHeading}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 -mt-1">
              A custom rate here overrides that organizer&apos;s plan default on every festival they run.
            </p>

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search an organizer by name or email to set a custom rate…"
              className="w-full max-w-md bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
            />

            {search.trim() ? (
              <div className="space-y-2">
                {searching && <p className="text-xs text-slate-400">Searching…</p>}
                {!searching && searchResults?.length === 0 && <p className="text-xs text-slate-400">No organizer accounts match.</p>}
                {searchResults?.map((row) => (
                  <OverrideRow key={`${row.id}:${row.overridePct}`} row={row} blockedNote={config.overrideBlockedNote} onChange={(pct) => setOverride(row.id, pct)} />
                ))}
              </div>
            ) : activeOverrides.length === 0 ? (
              <p className="text-xs text-slate-400 py-2">No custom rates set. Every organizer is on their plan default.</p>
            ) : (
              <div className="space-y-2">
                {activeOverrides.map((row) => (
                  <OverrideRow key={`${row.id}:${row.overridePct}`} row={row} blockedNote={config.overrideBlockedNote} onChange={(pct) => setOverride(row.id, pct)} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
