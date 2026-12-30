"use client";

import { useCallback, useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";
import ConfirmModal from "@/app/organizer-dashboard/components/attendees/ConfirmModal";
import { STREAMING_PLANS, formatStorage, type StreamingPlanId } from "@/app/organizer-dashboard/components/orgStreamingPlanShared";

// ---------------------------------------------------------------- types

type Overview = {
  bunny: {
    configured: boolean;
    usedBytes: number | null;
    videoCount: number | null;
    manualCapGB: number | null;
    capacityBytes: number | null;
  };
  screening: {
    assignedGB: number;
    assignedMB: number;
    quotaUsedMB: number;
    liveUsedMB: number;
    freedMB: number;
    remainingMB: number;
    planCount: number;
    playlistCount: number;
    videoCount: number;
    suspendedPlaylists: number;
  };
  projects: {
    usedMB: number;
    projectCount: number;
    videoProjectCount: number;
    suspendedProjects: number;
    projectsMissingSize: number;
  };
  liveTotalMB: number;
};

type OrganizerRow = {
  id: string;
  name: string;
  email: string;
  plan: { planId: string; storageGB: number; grantedByAdmin: boolean; grantedByAdminName: string | null; adminNote: string | null; purchasedAt: string } | null;
  quotaUsedMB: number;
  liveUsedMB: number;
  freedMB: number;
  remainingMB: number;
  festival: { id: string; slug: string; name: string } | null;
  playlistCount: number;
  videoCount: number;
};

type ScreeningItem = {
  id: string;
  title: string;
  fileSizeMB: number;
  uploadStatus: string;
  watchUrl: string | null;
  bunnyVideoId: string | null;
  createdAt: string;
};

type PlaylistRow = {
  id: string;
  title: string;
  status: string;
  suspensionReason: string | null;
  suspendedAt: string | null;
  createdAt: string;
  festival: { id: string; slug: string; name: string };
  organizer: { id: string; name: string; email: string } | null;
  scheduleStatuses: string[];
  items: ScreeningItem[];
};

type ProjectVideo = { url: string; sizeMB: number | null; measured: boolean } | null;

type ProjectRow = {
  id: string;
  title: string;
  slug: string;
  projectType: string | null;
  visibility: string;
  suspended: boolean;
  suspendReason: string | null;
  createdAt: string;
  creator: { id: string; name: string; email: string } | null;
  trailer: ProjectVideo;
  main: ProjectVideo;
  totalSizeMB: number;
};

type CreatorRow = { id: string; name: string; email: string; projectCount: number; totalSizeMB: number };

// ---------------------------------------------------------------- format helpers

const MB = 1024 * 1024;
const fmtMB = (mb: number | null | undefined) => {
  const n = Number(mb) || 0;
  return n >= 1024 ? `${(n / 1024).toFixed(1)} GB` : `${n.toFixed(n < 10 ? 1 : 0)} MB`;
};
const fmtBytes = (b: number | null | undefined) => {
  if (b == null || Number.isNaN(Number(b))) return "—";
  const n = Number(b);
  return n >= 1024 ** 3 ? `${(n / 1024 ** 3).toFixed(1)} GB` : `${(n / MB).toFixed(0)} MB`;
};

// ---------------------------------------------------------------- capacity graph

function pctW(part: number | null | undefined, whole: number | null | undefined) {
  const p = Number(part) || 0;
  const w = Number(whole) || 0;
  return w > 0 ? `${Math.min(100, Math.max(p > 0 ? 0.5 : 0, (p / w) * 100))}%` : "0%";
}

// The platform's actual Bunny storage right now — screening videos currently
// held + project videos. NOT the billed quota (that never shrinks).
function CapacityCard({ ov, onSaveCap }: { ov: Overview; onSaveCap: (gb: number | null) => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(ov.bunny.manualCapGB?.toString() ?? "");
  const [saving, setSaving] = useState(false);

  const capacity = ov.bunny.capacityBytes;
  const screeningBytes = ov.screening.liveUsedMB * MB;
  const projectBytes = ov.projects.usedMB * MB;
  const ourLive = screeningBytes + projectBytes;
  // Prefer Bunny's own reported usage; fall back to our live tally.
  const bunnyUsed = ov.bunny.usedBytes ?? ourLive;
  const otherBytes = ov.bunny.usedBytes != null ? Math.max(0, ov.bunny.usedBytes - ourLive) : 0;
  const free = capacity != null ? Math.max(0, capacity - bunnyUsed) : null;

  return (
    <div className="glass rounded-lg p-6">
      <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
        <div>
          <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">Bunny Storage — Actual</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {ov.bunny.configured
              ? `Live usage on the shared Bunny library${ov.bunny.videoCount != null ? ` · ${ov.bunny.videoCount} videos` : ""}`
              : "Bunny Stream not connected — figures are our own live tally of stored videos."}
          </p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-black text-accent">{fmtBytes(bunnyUsed)}</p>
          <p className="text-[11px] text-slate-400">of {capacity != null ? fmtBytes(capacity) : "unknown"} capacity</p>
        </div>
      </div>

      {capacity != null ? (
        <>
          <div className="flex h-3 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 gap-[2px]">
            <div className="bg-primary" style={{ width: pctW(screeningBytes, capacity) }} title={`Screenings ${fmtMB(ov.screening.liveUsedMB)}`} />
            <div className="bg-[#1cac78]" style={{ width: pctW(projectBytes, capacity) }} title={`Projects ${fmtMB(ov.projects.usedMB)}`} />
            {otherBytes > 0 && <div className="bg-slate-400 dark:bg-slate-500" style={{ width: pctW(otherBytes, capacity) }} title="Other Bunny usage" />}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2.5 text-[11px]">
            <Legend color="#0177cf" label="Screening videos" value={fmtMB(ov.screening.liveUsedMB)} />
            <Legend color="#1cac78" label="Project videos" value={fmtMB(ov.projects.usedMB)} />
            {otherBytes > 0 && <Legend color="#94a3b8" label="Other" value={fmtBytes(otherBytes)} />}
            <Legend color="#e2e8f0" label="Free" value={free != null ? fmtBytes(free) : "—"} />
          </div>
        </>
      ) : (
        <p className="text-xs text-amber-600 dark:text-amber-400 bg-amber-500/5 border border-amber-500/20 rounded-lg px-3.5 py-3">
          Bunny bills by usage, so there&apos;s no fixed capacity. Set a storage budget below to enable the capacity graph.
        </p>
      )}

      <p className="text-[10px] text-slate-400 mt-2">
        Actual bytes stored now. Organizers are billed on cumulative upload volume (their <span className="font-bold">quota</span>), tracked separately below — deleting videos after an event frees Bunny space but doesn&apos;t restore quota.
      </p>

      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 flex-wrap">
        <span className="text-[11px] font-bold text-slate-500">Storage budget:</span>
        {editing ? (
          <>
            <input
              type="number"
              min={1}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="GB"
              className="w-24 px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
            />
            <span className="text-[11px] text-slate-400">GB</span>
            <button
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                await onSaveCap(value.trim() ? Math.round(Number(value)) : null);
                setSaving(false);
                setEditing(false);
              }}
              className="btn-red text-[11px] px-3 py-1.5 font-black disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save"}
            </button>
            <button onClick={() => { setEditing(false); setValue(ov.bunny.manualCapGB?.toString() ?? ""); }} className="btn-ghost text-[11px] px-3 py-1.5 border">
              Cancel
            </button>
          </>
        ) : (
          <>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {ov.bunny.manualCapGB != null ? formatStorage(ov.bunny.manualCapGB) : "not set"}
            </span>
            <button onClick={() => setEditing(true)} className="text-[11px] font-bold text-accent hover:underline">
              {ov.bunny.manualCapGB != null ? "Change" : "Set"}
            </button>
                      </>
        )}
      </div>
    </div>
  );
}

function Legend({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
      <span className="w-2.5 h-2.5 rounded-sm" style={{ background: color }} />
      <span className="font-bold text-slate-700 dark:text-slate-300">{label}</span>
      {value}
    </span>
  );
}

// Screening plan economy — assigned vs billed-quota-used vs remaining, with
// the reclaimed (deleted-after-event) slice called out.
function QuotaCard({ ov }: { ov: Overview }) {
  const s = ov.screening;
  const assigned = s.assignedMB;
  const usedPct = assigned > 0 ? Math.round((s.quotaUsedMB / assigned) * 100) : 0;
  return (
    <div className="glass rounded-lg p-6">
      <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
        <div>
          <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">Screening Storage Quota</h3>
          <p className="text-xs text-slate-400 mt-0.5">Billed lifetime upload volume against storage assigned to organizers ({s.planCount} plans).</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-black text-accent">{fmtMB(s.quotaUsedMB)}</p>
          <p className="text-[11px] text-slate-400">of {formatStorage(s.assignedGB)} assigned · {usedPct}%</p>
        </div>
      </div>

      <div className="flex h-3 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 gap-[2px]">
        <div className="bg-primary" style={{ width: pctW(s.liveUsedMB * MB, assigned) }} title={`Live ${fmtMB(s.liveUsedMB)}`} />
        <div className="bg-[#7cc4ec]" style={{ width: pctW(s.freedMB * MB, assigned) }} title={`Reclaimed ${fmtMB(s.freedMB)}`} />
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1 mt-2.5 text-[11px]">
        <Legend color="#0177cf" label="Live (on Bunny)" value={fmtMB(s.liveUsedMB)} />
        <Legend color="#7cc4ec" label="Reclaimed (deleted)" value={fmtMB(s.freedMB)} />
        <Legend color="#e2e8f0" label="Quota remaining" value={fmtMB(s.remainingMB)} />
      </div>
    </div>
  );
}

function StatTiles({ ov }: { ov: Overview }) {
  const s = ov.screening;
  const usedPct = s.assignedMB > 0 ? Math.round((s.quotaUsedMB / s.assignedMB) * 100) : 0;
  const bunnyUsed = ov.bunny.usedBytes ?? ov.liveTotalMB * MB;
  const tiles = [
    { label: "Assigned to organizers", value: formatStorage(s.assignedGB), sub: `${s.planCount} streaming plans` },
    { label: "Quota used (billed)", value: fmtMB(s.quotaUsedMB), sub: `${usedPct}% of assigned · never decreases` },
    { label: "Quota remaining", value: fmtMB(s.remainingMB), sub: "headroom before organizers hit limits" },
    { label: "Reclaimed after events", value: fmtMB(s.freedMB), sub: "freed on Bunny · still counts as billed" },
    { label: "Live screening videos", value: fmtMB(s.liveUsedMB), sub: `${s.videoCount} videos · ${s.playlistCount} playlists` },
    { label: "Live project videos", value: fmtMB(ov.projects.usedMB), sub: `${ov.projects.videoProjectCount} projects${ov.projects.projectsMissingSize ? ` · ${ov.projects.projectsMissingSize} pending size` : ""}` },
    { label: "Total on Bunny now", value: fmtBytes(bunnyUsed), sub: ov.bunny.capacityBytes != null ? `of ${fmtBytes(ov.bunny.capacityBytes)} capacity` : "capacity unknown" },
    { label: "Suspended content", value: String(s.suspendedPlaylists + ov.projects.suspendedProjects), sub: `${s.suspendedPlaylists} playlists · ${ov.projects.suspendedProjects} projects` },
  ];
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {tiles.map((t) => (
        <div key={t.label} className="glass rounded-lg p-4">
          <p className="text-lg font-black text-slate-900 dark:text-white">{t.value}</p>
          <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mt-0.5">{t.label}</p>
          <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">{t.sub}</p>
        </div>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------- storage grant modal

type GrantTarget = { id: string; name: string; email: string; plan: { planId: string; storageGB: number; adminNote: string | null } | null };

function ManageStorageModal({ initial, onClose, onSaved }: { initial: GrantTarget | null; onClose: () => void; onSaved: () => void }) {
  const [target, setTarget] = useState<GrantTarget | null>(initial);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<GrantTarget[]>([]);

  const [planId, setPlanId] = useState<StreamingPlanId | "custom">((initial?.plan?.planId as StreamingPlanId) ?? "basic");
  const [customGB, setCustomGB] = useState(initial?.plan?.planId === "custom" ? String(initial.plan.storageGB) : "");
  const [note, setNote] = useState(initial?.plan?.adminNote ?? "");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      if (target || search.trim().length < 2) {
        setResults([]);
        return;
      }
      fetch(`/api/v1/admin/video-storage/organizer-search?q=${encodeURIComponent(search.trim())}`)
        .then((r) => r.json())
        .then((j) => setResults(j.data ?? []))
        .catch(() => setResults([]));
    }, 200);
    return () => clearTimeout(t);
  }, [search, target]);

  const pick = (t: GrantTarget) => {
    setTarget(t);
    setPlanId((t.plan?.planId as StreamingPlanId) ?? "basic");
    setCustomGB(t.plan?.planId === "custom" ? String(t.plan.storageGB) : "");
    setNote(t.plan?.adminNote ?? "");
  };

  const save = async () => {
    if (!target) return;
    setSaving(true);
    setErr("");
    const body: Record<string, unknown> = { planId, note: note.trim() || undefined };
    if (planId === "custom") body.storageGB = Math.round(Number(customGB));
    const res = await fetch(`/api/v1/admin/video-storage/organizers/${target.id}/plan`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSaving(false);
    if (res.ok) { onSaved(); onClose(); }
    else setErr((await res.json().catch(() => null))?.error?.message ?? "Something went wrong.");
  };

  if (!target) {
    return (
      <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
        <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />
        <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-3">
          <h2 className="text-base font-black text-slate-900 dark:text-white">Assign Storage</h2>
          <p className="text-xs text-slate-400">Search for any organizer account to grant or adjust their screening storage.</p>
          <input
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Organizer name or email…"
            className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
          />
          <div className="space-y-1 max-h-64 overflow-y-auto">
            {results.map((r) => (
              <button
                key={r.id}
                onClick={() => pick(r)}
                className="w-full text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-primary/50 hover:bg-primary/5"
              >
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{r.name}</p>
                <p className="text-[10px] text-slate-400">{r.email}{r.plan ? ` · ${formatStorage(r.plan.storageGB)} plan` : " · no plan"}</p>
              </button>
            ))}
            {search.trim().length >= 2 && results.length === 0 && (
              <p className="text-[11px] text-slate-400 py-2">No matching organizer accounts.</p>
            )}
          </div>
          <button onClick={onClose} className="w-full btn-ghost text-xs px-4 py-2.5 border">Cancel</button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div>
          <h2 className="text-base font-black text-slate-900 dark:text-white">{initial ? "Manage Storage" : "Assign Storage"}</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {target.name} · {target.email}
            {!initial && <button onClick={() => setTarget(null)} className="ml-2 text-accent font-bold hover:underline">change</button>}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {(Object.values(STREAMING_PLANS)).map((p) => (
            <button
              key={p.id}
              onClick={() => setPlanId(p.id)}
              className={`px-3 py-2.5 rounded-lg border text-left transition-all ${planId === p.id ? "border-primary bg-primary/10" : "border-slate-200 dark:border-slate-700"}`}
            >
              <p className="text-xs font-black text-slate-800 dark:text-slate-200">{p.name}</p>
              <p className="text-[10px] text-slate-400">{formatStorage(p.storageGB)}</p>
            </button>
          ))}
          <button
            onClick={() => setPlanId("custom")}
            className={`px-3 py-2.5 rounded-lg border text-left transition-all col-span-2 ${planId === "custom" ? "border-primary bg-primary/10" : "border-slate-200 dark:border-slate-700"}`}
          >
            <p className="text-xs font-black text-slate-800 dark:text-slate-200">Custom amount</p>
            <p className="text-[10px] text-slate-400">Set an exact GB figure</p>
          </button>
        </div>

        {planId === "custom" && (
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              value={customGB}
              onChange={(e) => setCustomGB(e.target.value)}
              placeholder="e.g. 2048"
              className="w-32 px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
            />
            <span className="text-xs text-slate-400">GB {customGB && `= ${formatStorage(Math.round(Number(customGB)))}`}</span>
          </div>
        )}

        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Internal note (optional) — shown to the organizer in the notification"
          rows={2}
          className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
        />

        {err && <p className="text-[11px] text-red-500">{err}</p>}

        <div className="flex gap-2.5">
          <button onClick={onClose} className="flex-1 btn-ghost text-xs px-4 py-2.5 border">Cancel</button>
          <button
            onClick={save}
            disabled={saving || (planId === "custom" && !(Number(customGB) > 0))}
            className="flex-1 btn-red text-xs px-4 py-2.5 font-black disabled:opacity-60"
          >
            {saving ? "Saving…" : "Assign Plan"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- creator storage

type CreatorStorageSettings = { freeGB: number | null; proGB: number | null; premiumGB: number | null; freeUpOnDelete: boolean };

function CreatorStorageSettingsCard() {
  const [settings, setSettings] = useState<CreatorStorageSettings | null>(null);
  const [freeGB, setFreeGB] = useState("");
  const [freeUnlimited, setFreeUnlimited] = useState(false);
  const [proGB, setProGB] = useState("");
  const [proUnlimited, setProUnlimited] = useState(false);
  const [premiumGB, setPremiumGB] = useState("");
  const [premiumUnlimited, setPremiumUnlimited] = useState(true);
  const [freeUpOnDelete, setFreeUpOnDelete] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");

  const apply = (s: CreatorStorageSettings) => {
    setSettings(s);
    setFreeGB(s.freeGB?.toString() ?? ""); setFreeUnlimited(s.freeGB === null);
    setProGB(s.proGB?.toString() ?? ""); setProUnlimited(s.proGB === null);
    setPremiumGB(s.premiumGB?.toString() ?? ""); setPremiumUnlimited(s.premiumGB === null);
    setFreeUpOnDelete(s.freeUpOnDelete);
  };

  const loadSettings = useCallback(() => {
    setLoadError("");
    fetch("/api/v1/admin/creator-storage/settings")
      .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
      .then(({ ok, j }) => {
        if (ok && j?.data) apply(j.data);
        else setLoadError(j?.error?.message ?? "Could not load storage quota settings.");
      })
      .catch(() => setLoadError("Could not load storage quota settings."));
  }, []);

  useEffect(() => {
    const t = setTimeout(loadSettings, 0);
    return () => clearTimeout(t);
  }, [loadSettings]);

  const save = async () => {
    setSaving(true);
    setSaved(false);
    setSaveError("");
    try {
      const body = {
        freeGB: freeUnlimited ? null : Math.round(Number(freeGB)) || null,
        proGB: proUnlimited ? null : Math.round(Number(proGB)) || null,
        premiumGB: premiumUnlimited ? null : Math.round(Number(premiumGB)) || null,
        freeUpOnDelete,
      };
      const res = await fetch("/api/v1/admin/creator-storage/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data) {
        apply(json.data);
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      } else {
        setSaveError(json?.error?.message ?? "Could not save storage quota settings.");
      }
    } catch {
      setSaveError("Could not save storage quota settings.");
    } finally {
      setSaving(false);
    }
  };

  if (loadError) {
    return (
      <div className="glass rounded-xl p-4 border border-red-200 dark:border-red-900/50 flex items-center justify-between gap-3">
        <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
        <button type="button" onClick={loadSettings} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
      </div>
    );
  }
  if (!settings) return <SkeletonList rows={2} />;

  const tierRow = (label: string, gb: string, setGb: (v: string) => void, unlimited: boolean, setUnlimited: (v: boolean) => void) => (
    <div className="flex items-center gap-3 py-2">
      <span className="text-xs font-bold text-slate-700 dark:text-slate-300 w-20 shrink-0">{label}</span>
      <input
        type="number"
        min={1}
        disabled={unlimited}
        value={unlimited ? "" : gb}
        onChange={(e) => setGb(e.target.value)}
        placeholder="GB"
        className="w-24 px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg disabled:opacity-40"
      />
      <span className="text-[11px] text-slate-400">GB</span>
      <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 cursor-pointer ml-2">
        <input type="checkbox" checked={unlimited} onChange={(e) => setUnlimited(e.target.checked)} />
        Unlimited
      </label>
    </div>
  );

  return (
    <div className="glass rounded-lg p-6">
      <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">Creator Video Storage Plans</h3>
      <p className="text-xs text-slate-400 mt-0.5">Default quota by creator membership tier — applies to everyone on that tier, on top of any individual bonus grant below.</p>

      <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
        {tierRow("Standard", freeGB, setFreeGB, freeUnlimited, setFreeUnlimited)}
        {tierRow("Pro", proGB, setProGB, proUnlimited, setProUnlimited)}
        {tierRow("Premium", premiumGB, setPremiumGB, premiumUnlimited, setPremiumUnlimited)}
      </div>

      <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
        <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide mb-2">When a creator deletes a project</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            onClick={() => setFreeUpOnDelete(true)}
            className={`text-left px-3 py-2.5 rounded-lg border transition-all ${freeUpOnDelete ? "border-primary bg-primary/10" : "border-slate-200 dark:border-slate-700"}`}
          >
            <p className="text-xs font-black text-slate-800 dark:text-slate-200">Free up the space (recommended)</p>
            <p className="text-[10px] text-slate-400">Their used-storage figure drops immediately.</p>
          </button>
          <button
            onClick={() => setFreeUpOnDelete(false)}
            className={`text-left px-3 py-2.5 rounded-lg border transition-all ${!freeUpOnDelete ? "border-primary bg-primary/10" : "border-slate-200 dark:border-slate-700"}`}
          >
            <p className="text-xs font-black text-slate-800 dark:text-slate-200">Keep counting it (never free)</p>
            <p className="text-[10px] text-slate-400">Lifetime upload total, deleting never reduces it.</p>
          </button>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button onClick={save} disabled={saving} className="btn-red text-[11px] px-4 py-2 font-black disabled:opacity-60">
          {saving ? "Saving…" : "Save Storage Plans"}
        </button>
        {saved && <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">Saved.</span>}
        {saveError && <span className="text-[11px] font-bold text-red-500">{saveError}</span>}
      </div>
    </div>
  );
}

type CreatorGrantTarget = { id: string; name: string; email: string; tier: string; bonusGB: number; adminNote: string | null };

function CreatorStorageGrantModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [target, setTarget] = useState<CreatorGrantTarget | null>(null);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<CreatorGrantTarget[]>([]);
  const [bonusGB, setBonusGB] = useState("0");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      if (target || search.trim().length < 2) { setResults([]); return; }
      fetch(`/api/v1/admin/creator-storage/creator-search?q=${encodeURIComponent(search.trim())}`)
        .then((r) => r.json())
        .then((j) => setResults(j.data ?? []))
        .catch(() => setResults([]));
    }, 200);
    return () => clearTimeout(t);
  }, [search, target]);

  const pick = (t: CreatorGrantTarget) => {
    setTarget(t);
    setBonusGB(String(t.bonusGB));
    setNote(t.adminNote ?? "");
  };

  const save = async () => {
    if (!target) return;
    setSaving(true);
    setErr("");
    const res = await fetch(`/api/v1/admin/creator-storage/creators/${target.id}/grant`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bonusGB: Math.round(Number(bonusGB)) || 0, note: note.trim() || undefined }),
    });
    setSaving(false);
    if (res.ok) { onSaved(); onClose(); }
    else setErr((await res.json().catch(() => null))?.error?.message ?? "Something went wrong.");
  };

  const tierLabel: Record<string, string> = { free: "Standard", pro: "Pro", premium: "Premium" };

  if (!target) {
    return (
      <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
        <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />
        <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-3">
          <h2 className="text-base font-black text-slate-900 dark:text-white">Grant Bonus Storage</h2>
          <p className="text-xs text-slate-400">Search for any creator account to add extra video storage on top of their tier default.</p>
          <input
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Creator name or email…"
            className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
          />
          <div className="space-y-1 max-h-64 overflow-y-auto">
            {results.map((r) => (
              <button
                key={r.id}
                onClick={() => pick(r)}
                className="w-full text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-primary/50 hover:bg-primary/5"
              >
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">{r.name}</p>
                <p className="text-[10px] text-slate-400">{r.email} · {tierLabel[r.tier] ?? "Standard"}{r.bonusGB > 0 ? ` · +${r.bonusGB} GB bonus` : ""}</p>
              </button>
            ))}
            {search.trim().length >= 2 && results.length === 0 && (
              <p className="text-[11px] text-slate-400 py-2">No matching creator accounts.</p>
            )}
          </div>
          <button onClick={onClose} className="w-full btn-ghost text-xs px-4 py-2.5 border">Cancel</button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div>
          <h2 className="text-base font-black text-slate-900 dark:text-white">Grant Bonus Storage</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            {target.name} · {target.email} · {tierLabel[target.tier] ?? "Standard"} plan
            <button onClick={() => setTarget(null)} className="ml-2 text-accent font-bold hover:underline">change</button>
          </p>
        </div>

        <div>
          <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide mb-1.5 block">Bonus storage (on top of tier default)</label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              value={bonusGB}
              onChange={(e) => setBonusGB(e.target.value)}
              className="w-32 px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
            />
            <span className="text-xs text-slate-400">GB extra</span>
          </div>
        </div>

        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Internal note (optional) — shown to the creator in the notification"
          rows={2}
          className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
        />

        {err && <p className="text-[11px] text-red-500">{err}</p>}

        <div className="flex gap-2.5">
          <button onClick={onClose} className="flex-1 btn-ghost text-xs px-4 py-2.5 border">Cancel</button>
          <button onClick={save} disabled={saving} className="flex-1 btn-red text-xs px-4 py-2.5 font-black disabled:opacity-60">
            {saving ? "Saving…" : "Save Grant"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- notice modal

function NoticeModal({ heading, onClose, onSend }: { heading: string; onClose: () => void; onSend: (title: string, body: string) => Promise<void> }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-3">
        <h2 className="text-base font-black text-slate-900 dark:text-white">{heading}</h2>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Subject"
          maxLength={120}
          className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
        />
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Message — delivered to their dashboard inbox and by email"
          rows={4}
          maxLength={1000}
          className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
        />
        <div className="flex gap-2.5">
          <button onClick={onClose} className="flex-1 btn-ghost text-xs px-4 py-2.5 border">Cancel</button>
          <button
            onClick={async () => { setSending(true); await onSend(title.trim(), body.trim()); setSending(false); onClose(); }}
            disabled={sending || !title.trim() || !body.trim()}
            className="flex-1 btn-red text-xs px-4 py-2.5 font-black disabled:opacity-60"
          >
            {sending ? "Sending…" : "Send Notice"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- download modal

type DownloadFile = { title: string; url: string; quality?: string; sizeBytes?: number };

function DownloadModal({ label, qs, onClose }: { label: string; qs: string; onClose: () => void }) {
  const [state, setState] = useState<{ loading: boolean; files: DownloadFile[]; error: string | null }>({
    loading: true,
    files: [],
    error: null,
  });

  useEffect(() => {
    let alive = true;
    fetch(`/api/v1/admin/video-storage/download?${qs}`)
      .then(async (r) => ({ ok: r.ok, json: await r.json().catch(() => null) }))
      .then(({ ok, json }) => {
        if (!alive) return;
        if (ok) setState({ loading: false, files: (json?.data?.files ?? []) as DownloadFile[], error: null });
        else setState({ loading: false, files: [], error: json?.error?.message ?? "Download unavailable." });
      })
      .catch(() => alive && setState({ loading: false, files: [], error: "Something went wrong." }));
    return () => {
      alive = false;
    };
  }, [qs]);

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-3">
        <h2 className="text-base font-black text-slate-900 dark:text-white">Download — {label}</h2>
        {state.loading ? (
          <p className="text-xs text-slate-400 py-4">Resolving download links from Bunny…</p>
        ) : state.error ? (
          <p className="text-xs text-amber-600 dark:text-amber-400 bg-amber-500/5 border border-amber-500/20 rounded-lg px-3.5 py-3">
            {state.error}
          </p>
        ) : (
          <>
            <p className="text-[11px] text-slate-400">Links are time-limited — open them now.</p>
            <div className="space-y-1.5 max-h-72 overflow-y-auto">
              {state.files.map((f, i) => (
                <a
                  key={i}
                  href={f.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-primary/50 hover:bg-primary/5"
                >
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">{f.title}</span>
                  <span className="text-[10px] text-slate-400 shrink-0">
                    {[f.quality, f.sizeBytes ? fmtBytes(f.sizeBytes) : null].filter(Boolean).join(" · ") || "download"}
                  </span>
                </a>
              ))}
            </div>
          </>
        )}
        <button onClick={onClose} className="w-full btn-ghost text-xs px-4 py-2.5 border">Close</button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- suspend modal

function SuspendModal({
  heading,
  audienceLabel,
  onClose,
  onConfirm,
}: {
  heading: string;
  audienceLabel: string;
  onClose: () => void;
  onConfirm: (opts: { reason?: string; notify: boolean; message?: string }) => Promise<void>;
}) {
  const [reason, setReason] = useState("");
  const [notify, setNotify] = useState(true);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-3">
        <h2 className="text-base font-black text-slate-900 dark:text-white">{heading}</h2>
        <input
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Internal reason (optional)"
          maxLength={500}
          className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
        />
        <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
          Send {audienceLabel} a notice (dashboard inbox + email)
        </label>
        {notify && (
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Custom message (optional) — leave blank to send the standard suspension notice"
            rows={3}
            maxLength={1000}
            className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
          />
        )}
        <div className="flex gap-2.5">
          <button onClick={onClose} className="flex-1 btn-ghost text-xs px-4 py-2.5 border">Cancel</button>
          <button
            onClick={async () => {
              setBusy(true);
              await onConfirm({ reason: reason.trim() || undefined, notify, message: notify ? message.trim() || undefined : undefined });
              setBusy(false);
              onClose();
            }}
            disabled={busy}
            className="flex-1 inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-xs font-black text-white bg-[#e22635] hover:bg-[#c81f2c] disabled:opacity-60"
          >
            {busy ? "Suspending…" : "Suspend"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- main panel

export default function AdminVideoStoragePanel() {
  const [ov, setOv] = useState<Overview | null>(null);
  const [tab, setTab] = useState<"screenings" | "projects">("screenings");

  const [organizers, setOrganizers] = useState<OrganizerRow[] | null>(null);
  const [playlists, setPlaylists] = useState<PlaylistRow[] | null>(null);
  const [projects, setProjects] = useState<ProjectRow[] | null>(null);
  const [creators, setCreators] = useState<CreatorRow[] | null>(null);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "active" | "suspended">("");
  const [expanded, setExpanded] = useState<string | null>(null);

  const [storageModal, setStorageModal] = useState<GrantTarget | "new" | null>(null);
  const [creatorGrantModal, setCreatorGrantModal] = useState(false);
  const [notice, setNotice] = useState<{ kind: "screening" | "project"; id: string; name: string } | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<{ kind: "screening" | "project"; id: string; name: string } | null>(null);
  const [download, setDownload] = useState<{ label: string; qs: string } | null>(null);
  const [confirm, setConfirm] = useState<{ title: string; message: string; run: () => Promise<void> } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [overviewError, setOverviewError] = useState("");
  const [listError, setListError] = useState("");

  const loadOverview = useCallback(() => {
    setOverviewError("");
    fetch("/api/v1/admin/video-storage")
      .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
      .then(({ ok, j }) => {
        if (ok && j?.data) setOv(j.data);
        else { setOv(null); setOverviewError(j?.error?.message ?? "Could not load video storage overview."); }
      })
      .catch(() => { setOv(null); setOverviewError("Could not load video storage overview."); });
  }, []);
  const loadScreenings = useCallback(() => {
    setListError("");
    fetch("/api/v1/admin/video-storage/screenings")
      .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
      .then(({ ok, j }) => {
        if (!ok || !j?.data) { setOrganizers([]); setPlaylists([]); setListError(j?.error?.message ?? "Could not load screenings."); return; }
        setOrganizers(j.data.organizers ?? []);
        setPlaylists(j.data.playlists ?? []);
      })
      .catch(() => { setOrganizers([]); setPlaylists([]); setListError("Could not load screenings."); });
  }, []);
  const loadProjects = useCallback(() => {
    setListError("");
    fetch("/api/v1/admin/video-storage/projects")
      .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
      .then(({ ok, j }) => {
        if (!ok || !j?.data) { setProjects([]); setCreators([]); setListError(j?.error?.message ?? "Could not load creator projects."); return; }
        setProjects(j.data.projects ?? []);
        setCreators(j.data.creators ?? []);
      })
      .catch(() => { setProjects([]); setCreators([]); setListError("Could not load creator projects."); });
  }, []);

  useEffect(() => {
    const t = setTimeout(loadOverview, 0);
    return () => clearTimeout(t);
  }, [loadOverview]);
  useEffect(() => {
    if (tab === "screenings" && playlists === null) {
      const t = setTimeout(loadScreenings, 0);
      return () => clearTimeout(t);
    }
    if (tab === "projects" && projects === null) {
      const t = setTimeout(loadProjects, 0);
      return () => clearTimeout(t);
    }
  }, [tab, playlists, projects, loadScreenings, loadProjects]);

  const refresh = () => {
    loadOverview();
    if (tab === "screenings") loadScreenings();
    else loadProjects();
  };

  const saveCap = async (gb: number | null) => {
    await fetch("/api/v1/admin/video-storage/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoStorageCapGB: gb }),
    });
    loadOverview();
  };

  const screeningAction = async (id: string, payload: Record<string, unknown>) => {
    setBusy(id);
    await fetch(`/api/v1/admin/video-storage/screenings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setBusy(null);
    refresh();
  };
  const projectAction = async (id: string, payload: Record<string, unknown>) => {
    setBusy(id);
    await fetch(`/api/v1/admin/video-storage/projects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setBusy(null);
    refresh();
  };

  const filteredPlaylists = (playlists ?? []).filter((p) => {
    if (statusFilter && p.status !== statusFilter) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return p.title.toLowerCase().includes(q) || p.festival.name.toLowerCase().includes(q) || (p.organizer?.name.toLowerCase().includes(q) ?? false);
  });
  const filteredProjects = (projects ?? []).filter((p) => {
    if (statusFilter === "suspended" && !p.suspended) return false;
    if (statusFilter === "active" && p.suspended) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return p.title.toLowerCase().includes(q) || (p.creator?.name.toLowerCase().includes(q) ?? false);
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-2xl font-bold text-slate-900 dark:text-white">Video &amp; Storage</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Everything on the shared Bunny library — organizer screenings and creator project videos. Manage storage plans, watch, download, suspend, and remove content.
        </p>
      </div>

      {overviewError ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{overviewError}</p>
          <button type="button" onClick={loadOverview} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : !ov ? <SkeletonList rows={2} /> : (
        <>
          <StatTiles ov={ov} />
          <div className="grid lg:grid-cols-2 gap-4">
            <CapacityCard ov={ov} onSaveCap={saveCap} />
            <QuotaCard ov={ov} />
          </div>
        </>
      )}
      {listError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{listError}</p>
          <button type="button" onClick={refresh} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 border-b border-slate-200 dark:border-slate-800">
        {(["screenings", "projects"] as const).map((t) => (
          <button
            key={t}
            onClick={() => { setTab(t); setQuery(""); setStatusFilter(""); setExpanded(null); }}
            className={`px-4 py-2.5 text-sm font-bold border-b-2 -mb-px transition-colors ${tab === t ? "border-primary text-accent" : "border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"}`}
          >
            {t === "screenings" ? "Organizer Screenings" : "Creator Projects"}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tab === "screenings" ? "Search playlists, festivals, organizers…" : "Search projects, creators…"}
          className="flex-1 min-w-[200px] px-3.5 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
        >
          <option value="">All</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {tab === "screenings" ? (
        <>
          {/* Organizer storage table */}
          <div className="glass rounded-lg p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="text-sm font-black text-slate-800 dark:text-slate-200">Organizer Storage</h3>
              <button onClick={() => setStorageModal("new")} className="btn-red text-[11px] px-3 py-1.5 font-black">+ Assign Storage</button>
            </div>
            {organizers === null ? <SkeletonList rows={3} /> : organizers.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">No organizers with streaming plans or online festivals yet.</p>
            ) : (
              <div className="space-y-2">
                {organizers.map((o) => {
                  const assignedMB = (o.plan?.storageGB ?? 0) * 1024;
                  const quotaPct = assignedMB > 0 ? Math.min(100, (o.quotaUsedMB / assignedMB) * 100) : 0;
                  const livePct = assignedMB > 0 ? Math.min(100, (o.liveUsedMB / assignedMB) * 100) : 0;
                  const pct = Math.round(quotaPct);
                  return (
                    <div key={o.id} className="border border-slate-100 dark:border-slate-800 rounded-xl p-3.5">
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{o.name}</p>
                          <p className="text-[10px] text-slate-400 truncate">{o.email}{o.festival ? ` · ${o.festival.name}` : ""}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {o.plan ? (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#1cac78]/10 text-[#1cac78]">
                              {o.plan.grantedByAdmin ? "Admin grant" : STREAMING_PLANS[o.plan.planId as StreamingPlanId]?.name ?? o.plan.planId} · {formatStorage(o.plan.storageGB)}
                            </span>
                          ) : (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-500/10 text-slate-500">No plan</span>
                          )}
                          <button
                            onClick={() => setStorageModal({ id: o.id, name: o.name, email: o.email, plan: o.plan ? { planId: o.plan.planId, storageGB: o.plan.storageGB, adminNote: o.plan.adminNote } : null })}
                            className="btn-ghost text-[10px] px-2.5 py-1 border"
                          >
                            Manage Storage
                          </button>
                        </div>
                      </div>
                      <div className="mt-2">
                        {/* Quota bar: filled portion = billed usage; the darker
                            inner sliver marks what's actually still on Bunny. */}
                        <div className="relative h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div className={`absolute inset-y-0 left-0 rounded-full ${pct >= 90 ? "bg-red-500" : pct >= 70 ? "bg-amber-500" : "bg-[#7cc4ec]"}`} style={{ width: `${quotaPct}%` }} />
                          <div className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${livePct}%` }} />
                        </div>
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1 text-[10px] text-slate-400">
                          <span>Quota <span className="font-bold text-slate-600 dark:text-slate-300">{fmtMB(o.quotaUsedMB)}</span> / {o.plan ? formatStorage(o.plan.storageGB) : "no plan"}</span>
                          <span>Live <span className="font-bold text-slate-600 dark:text-slate-300">{fmtMB(o.liveUsedMB)}</span></span>
                          {o.freedMB > 0 && <span>Reclaimed {fmtMB(o.freedMB)}</span>}
                          <span>Remaining <span className="font-bold text-slate-600 dark:text-slate-300">{fmtMB(o.remainingMB)}</span></span>
                          <span>{o.videoCount} videos</span>
                        </div>
                      </div>
                      {o.plan?.adminNote && <p className="text-[10px] text-slate-400 mt-1.5 italic">Note: {o.plan.adminNote}</p>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Playlists */}
          {playlists === null ? <SkeletonList rows={4} /> : (
            <div className="space-y-3">
              {filteredPlaylists.map((p) => (
                <div key={p.id} className="glass rounded-lg p-4">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{p.title}</p>
                        {p.status === "suspended" && (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#e22635]/10 text-[#e22635]">Suspended</span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {p.festival.name} · {p.organizer?.name ?? "Unknown organizer"} · {p.items.length} videos ·{" "}
                        {fmtMB(p.items.reduce((s, v) => s + v.fileSizeMB, 0))}
                      </p>
                      {p.suspensionReason && <p className="text-[10px] text-[#e22635] mt-1">Reason: {p.suspensionReason}</p>}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button onClick={() => setExpanded(expanded === p.id ? null : p.id)} className="btn-ghost text-[10px] px-2.5 py-1 border">
                        {expanded === p.id ? "Hide" : "Videos"}
                      </button>
                      {p.items.length > 0 && (
                        <button onClick={() => setDownload({ label: p.title, qs: `type=playlist&playlistId=${p.id}` })} className="btn-ghost text-[10px] px-2.5 py-1 border">Download all</button>
                      )}
                      <button
                        disabled={busy === p.id}
                        onClick={() =>
                          p.status === "suspended"
                            ? screeningAction(p.id, { action: "unsuspend" })
                            : setSuspendTarget({ kind: "screening", id: p.id, name: p.title })
                        }
                        className="btn-ghost text-[10px] px-2.5 py-1 border disabled:opacity-50"
                      >
                        {p.status === "suspended" ? "Unsuspend" : "Suspend"}
                      </button>
                      <button onClick={() => setNotice({ kind: "screening", id: p.id, name: p.title })} className="btn-ghost text-[10px] px-2.5 py-1 border">Notice</button>
                      <button
                        onClick={() => setConfirm({
                          title: "Delete this playlist?",
                          message: `Deletes "${p.title}", all ${p.items.length} videos, and their Bunny assets. This can't be undone.`,
                          run: async () => {
                            setBusy(p.id);
                            await fetch(`/api/v1/admin/video-storage/screenings/${p.id}`, { method: "DELETE" });
                            setBusy(null);
                            refresh();
                          },
                        })}
                        className="btn-ghost text-[10px] px-2.5 py-1 border text-[#e22635]"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {expanded === p.id && (
                    <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                      {p.items.length === 0 && <p className="text-[11px] text-slate-400">No videos.</p>}
                      {p.items.map((v) => (
                        <div key={v.id} className="flex items-center gap-2 p-2 rounded-lg bg-slate-50/60 dark:bg-slate-900/30">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">{v.title}</p>
                            <p className="text-[10px] text-slate-400">{fmtMB(v.fileSizeMB)} · {v.uploadStatus}</p>
                          </div>
                          {v.watchUrl && (
                            <a href={v.watchUrl} target="_blank" rel="noopener noreferrer" className="text-[10px] font-bold text-accent hover:underline shrink-0">Watch</a>
                          )}
                          <button onClick={() => setDownload({ label: v.title, qs: `type=screening&itemId=${v.id}` })} className="text-[10px] font-bold text-accent hover:underline shrink-0">Download</button>
                          <button
                            onClick={() => setConfirm({
                              title: "Delete this video?",
                              message: `Removes "${v.title}" from the playlist and deletes its Bunny asset.`,
                              run: async () => {
                                await fetch(`/api/v1/admin/video-storage/screenings/${p.id}?itemId=${v.id}`, { method: "DELETE" });
                                refresh();
                              },
                            })}
                            className="text-[10px] font-bold text-[#e22635] hover:underline shrink-0"
                          >
                            Delete
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {filteredPlaylists.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-10 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">No screening playlists match.</p>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          <CreatorStorageSettingsCard />

          {/* Creators aggregation */}
          <div className="glass rounded-lg p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="text-sm font-black text-slate-800 dark:text-slate-200">Creators by Storage</h3>
              <button onClick={() => setCreatorGrantModal(true)} className="btn-red text-[11px] px-3 py-1.5 font-black">+ Grant Bonus Storage</button>
            </div>
            {creators === null ? <SkeletonList rows={3} /> : creators.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">No creator project videos on Bunny yet.</p>
            ) : (
              <div className="space-y-2">
                {creators.slice(0, 15).map((c) => {
                  const max = creators[0]?.totalSizeMB || 1;
                  return (
                    <div key={c.id} className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 w-40 truncate shrink-0">{c.name}</span>
                      <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full rounded-full bg-[#1cac78]" style={{ width: `${Math.max(2, (c.totalSizeMB / max) * 100)}%` }} />
                      </div>
                      <span className="text-[10px] text-slate-400 shrink-0 w-24 text-right">{fmtMB(c.totalSizeMB)} · {c.projectCount}p</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Projects */}
          {projects === null ? <SkeletonList rows={4} /> : (
            <div className="space-y-3">
              {filteredProjects.map((p) => (
                <div key={p.id} className="glass rounded-lg p-4">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <a href={`/projects/${p.slug}`} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-slate-800 dark:text-slate-200 hover:text-accent">{p.title}</a>
                        {p.suspended && <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#e22635]/10 text-[#e22635]">Suspended</span>}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {p.creator?.name ?? "Unknown"} · {p.projectType ?? "project"} · {p.visibility} · {fmtMB(p.totalSizeMB)}
                      </p>
                      {p.suspendReason && <p className="text-[10px] text-[#e22635] mt-1">Reason: {p.suspendReason}</p>}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        disabled={busy === p.id}
                        onClick={() =>
                          p.suspended
                            ? projectAction(p.id, { action: "unsuspend" })
                            : setSuspendTarget({ kind: "project", id: p.id, name: p.title })
                        }
                        className="btn-ghost text-[10px] px-2.5 py-1 border disabled:opacity-50"
                      >
                        {p.suspended ? "Unsuspend" : "Suspend"}
                      </button>
                      <button onClick={() => setNotice({ kind: "project", id: p.id, name: p.title })} className="btn-ghost text-[10px] px-2.5 py-1 border">Notice</button>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                    {(["trailer", "main"] as const).map((target) => {
                      const vid = p[target];
                      if (!vid) return null;
                      return (
                        <div key={target} className="flex items-center gap-2 p-2 rounded-lg bg-slate-50/60 dark:bg-slate-900/30">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-slate-700 dark:text-slate-300 capitalize">{target}</p>
                            <p className="text-[10px] text-slate-400">{vid.measured ? fmtMB(vid.sizeMB ?? 0) : "size pending…"}</p>
                          </div>
                          <a href={vid.url} target="_blank" rel="noopener noreferrer" className="text-[10px] font-bold text-accent hover:underline shrink-0">Watch</a>
                          <button onClick={() => setDownload({ label: `${p.title} — ${target}`, qs: `type=project&projectId=${p.id}&target=${target}` })} className="text-[10px] font-bold text-accent hover:underline shrink-0">Download</button>
                          <button
                            onClick={() => setConfirm({
                              title: `Delete the ${target} video?`,
                              message: `Deletes the ${target} on "${p.title}" and its Bunny asset. The creator is notified.`,
                              run: async () => {
                                await fetch(`/api/v1/admin/video-storage/projects/${p.id}?target=${target}`, { method: "DELETE" });
                                refresh();
                              },
                            })}
                            className="text-[10px] font-bold text-[#e22635] hover:underline shrink-0"
                          >
                            Delete
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
              {filteredProjects.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-10 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">No projects match.</p>
              )}
            </div>
          )}
        </>
      )}

      {storageModal && (
        <ManageStorageModal
          initial={storageModal === "new" ? null : storageModal}
          onClose={() => setStorageModal(null)}
          onSaved={refresh}
        />
      )}
      {creatorGrantModal && (
        <CreatorStorageGrantModal onClose={() => setCreatorGrantModal(false)} onSaved={loadProjects} />
      )}
      {notice && (
        <NoticeModal
          heading={`Send notice — ${notice.name}`}
          onClose={() => setNotice(null)}
          onSend={async (title, body) => {
            const url = notice.kind === "screening"
              ? `/api/v1/admin/video-storage/screenings/${notice.id}`
              : `/api/v1/admin/video-storage/projects/${notice.id}`;
            await fetch(url, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "notice", title, body }),
            });
          }}
        />
      )}
      {suspendTarget && (
        <SuspendModal
          heading={suspendTarget.kind === "screening" ? `Suspend screening — ${suspendTarget.name}` : `Suspend project — ${suspendTarget.name}`}
          audienceLabel={suspendTarget.kind === "screening" ? "the organizer" : "the creator"}
          onClose={() => setSuspendTarget(null)}
          onConfirm={async (opts) => {
            const payload = { action: "suspend", ...opts };
            if (suspendTarget.kind === "screening") await screeningAction(suspendTarget.id, payload);
            else await projectAction(suspendTarget.id, payload);
          }}
        />
      )}
      {download && <DownloadModal label={download.label} qs={download.qs} onClose={() => setDownload(null)} />}
      <ConfirmModal
        open={!!confirm}
        title={confirm?.title ?? ""}
        message={confirm?.message ?? ""}
        confirmLabel="Confirm"
        destructive
        onConfirm={async () => { const c = confirm; setConfirm(null); await c?.run(); }}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
