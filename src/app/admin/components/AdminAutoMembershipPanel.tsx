"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";

type Duration = "monthly" | "annual" | "custom";
type PlanId = "pro" | "premium";

type Setting = {
  isActive: boolean;
  campaignName: string;
  startDate: string;
  endDate: string;
  targetCreator: boolean;
  targetOrganizer: boolean;
  planId: PlanId;
  durationType: Duration;
  durationDays: number | null;
  emailSubject: string;
  emailBody: string;
};

type GrantRow = {
  id: string;
  user: { id: string; name: string; email: string };
  role: string;
  planId: string;
  grantedAt: string;
};

const inputCls =
  "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";
const labelCls = "block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5";
const PLAN_LABEL: Record<PlanId, string> = { pro: "Pro", premium: "Premium" };

function toLocalInput(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fmtDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

export default function AdminAutoMembershipPanel() {
  const [setting, setSetting] = useState<Setting | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [grantsError, setGrantsError] = useState("");
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [grants, setGrants] = useState<GrantRow[] | null>(null);

  const load = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await fetch("/api/v1/admin/auto-membership");
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.data) {
        setSetting(null);
        setLoadError(json?.error?.message ?? "Could not load Auto Membership settings.");
        return;
      }
      setSetting(json.data);
    } catch {
      setSetting(null);
      setLoadError("Could not load Auto Membership settings.");
    } finally {
      setLoading(false);
    }
  };

  const loadGrants = async () => {
    setGrantsError("");
    try {
      const res = await fetch("/api/v1/admin/auto-membership/grants");
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.data) {
        setGrants([]);
        setGrantsError(json?.error?.message ?? "Could not load gifted memberships.");
        return;
      }
      setGrants(json.data);
    } catch {
      setGrants([]);
      setGrantsError("Could not load gifted memberships.");
    }
  };

  useEffect(() => {
    const t = setTimeout(() => {
      load();
      loadGrants();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const patch = (partial: Partial<Setting>) => setSetting((s) => (s ? { ...s, ...partial } : s));

  const handleSave = async (nextActive?: boolean) => {
    if (!setting) return;
    const payload = nextActive === undefined ? setting : { ...setting, isActive: nextActive };
    if (!payload.campaignName.trim()) {
      setError("Name this campaign.");
      return;
    }
    if (!payload.targetCreator && !payload.targetOrganizer) {
      setError("Target at least one role.");
      return;
    }
    if (new Date(payload.startDate).getTime() >= new Date(payload.endDate).getTime()) {
      setError("End date must be after the start date.");
      return;
    }
    if (payload.durationType === "custom" && !payload.durationDays) {
      setError("Enter a length in days for the custom season.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/v1/admin/auto-membership", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error?.message ?? "Couldn't save the campaign.");
        return;
      }
      setSetting(json.data);
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    } catch {
      setError("Couldn't save the campaign.");
    } finally {
      setSaving(false);
    }
  };

  const handleRunNow = async () => {
    setRunning(true);
    try {
      const res = await fetch("/api/v1/admin/auto-membership/run", { method: "POST" });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        await loadGrants();
        setError("");
        if (json?.data) {
          setSaved(true);
          setTimeout(() => setSaved(false), 1500);
        }
      } else {
        setError(json?.error?.message ?? "Couldn't run the sweep.");
      }
    } catch {
      setError("Couldn't run the sweep.");
    } finally {
      setRunning(false);
    }
  };

  if (loading) {
    return (
      <div>
        <h1 className="text-xl font-black text-slate-900 dark:text-white mb-1">Auto Membership</h1>
        <p className="text-sm text-slate-500 mb-6">Gift a free plan to everyone who joins during a window you set.</p>
        <SkeletonList rows={4} />
      </div>
    );
  }

  if (loadError || !setting) {
    return (
      <div className="max-w-3xl space-y-4">
        <h1 className="text-xl font-black text-slate-900 dark:text-white">Auto Membership</h1>
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Could not load Auto Membership settings."}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      </div>
    );
  }

  const windowIsLive = setting.isActive && new Date() >= new Date(setting.startDate) && new Date() <= new Date(setting.endDate);

  return (
    <div className="max-w-3xl">
      <div className="flex items-start justify-between gap-4 mb-1">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">Auto Membership</h1>
          <p className="text-sm text-slate-500 mt-1">
            Anyone who joins as a targeted role between the start and end date automatically gets a free plan, gifted by email.
          </p>
        </div>
        <button
          type="button"
          onClick={() => { patch({ isActive: !setting.isActive }); handleSave(!setting.isActive); }}
          disabled={saving}
          className={`shrink-0 flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-black transition-all disabled:opacity-50 ${
            setting.isActive
              ? "bg-[#1cac78]/10 text-[#1cac78] hover:bg-[#1cac78]/15"
              : "bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
          }`}
        >
          <span className={`w-2 h-2 rounded-full ${setting.isActive ? "bg-[#1cac78]" : "bg-slate-400"}`} />
          {setting.isActive ? "System On" : "System Off"}
        </button>
      </div>

      {setting.isActive && (
        <p className={`text-xs font-bold mb-6 ${windowIsLive ? "text-[#1cac78]" : "text-amber-500"}`}>
          {windowIsLive ? "Live — new joiners in this window are being gifted right now." : "On, but outside the configured date window right now."}
        </p>
      )}
      {!setting.isActive && <div className="mb-6" />}

      <div className="space-y-5 p-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40">
        <div>
          <label className={labelCls}>Campaign Name</label>
          <input
            type="text"
            value={setting.campaignName}
            onChange={(e) => patch({ campaignName: e.target.value })}
            placeholder="e.g. Monsoon Launch Season"
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Joins From</label>
            <input
              type="datetime-local"
              value={toLocalInput(setting.startDate)}
              onChange={(e) => patch({ startDate: new Date(e.target.value).toISOString() })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Joins Until</label>
            <input
              type="datetime-local"
              value={toLocalInput(setting.endDate)}
              onChange={(e) => patch({ endDate: new Date(e.target.value).toISOString() })}
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>Target Roles</label>
          <div className="flex items-center gap-5">
            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={setting.targetCreator} onChange={(e) => patch({ targetCreator: e.target.checked })} />
              Creator
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={setting.targetOrganizer} onChange={(e) => patch({ targetOrganizer: e.target.checked })} />
              Organizer (Festival Organizer)
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Plan To Gift</label>
            <select value={setting.planId} onChange={(e) => patch({ planId: e.target.value as PlanId })} className={inputCls}>
              <option value="pro">Pro</option>
              <option value="premium">Premium</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Duration</label>
            <select value={setting.durationType} onChange={(e) => patch({ durationType: e.target.value as Duration })} className={inputCls}>
              <option value="monthly">1 Month</option>
              <option value="annual">1 Year</option>
              <option value="custom">Custom Season (days)</option>
            </select>
          </div>
        </div>

        {setting.durationType === "custom" && (
          <div className="max-w-[200px]">
            <label className={labelCls}>Season Length (days)</label>
            <input
              type="number"
              min={1}
              value={setting.durationDays ?? ""}
              onChange={(e) => patch({ durationDays: e.target.value ? Number(e.target.value) : null })}
              placeholder="e.g. 90"
              className={inputCls}
            />
          </div>
        )}

        <div>
          <label className={labelCls}>Gift Email Subject</label>
          <input type="text" value={setting.emailSubject} onChange={(e) => patch({ emailSubject: e.target.value })} className={inputCls} />
        </div>
        <div>
          <label className={labelCls}>Gift Email Body</label>
          <textarea
            value={setting.emailBody}
            onChange={(e) => patch({ emailBody: e.target.value })}
            rows={7}
            className={`${inputCls} resize-y`}
          />
          <p className="text-[11px] text-slate-400 mt-1.5">
            Placeholders: <code>{"{{name}}"}</code> <code>{"{{roleLabel}}"}</code> <code>{"{{planName}}"}</code>{" "}
            <code>{"{{campaignName}}"}</code> <code>{"{{expiresDate}}"}</code>
          </p>
        </div>

        {error && <p className="text-xs text-red-500 font-semibold">{error}</p>}

        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => handleSave()}
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-bold hover:bg-primary/90 disabled:opacity-50 transition-all"
          >
            {saving ? "Saving…" : "Save Campaign"}
          </button>
          <button
            type="button"
            onClick={handleRunNow}
            disabled={running || !setting.isActive}
            title={!setting.isActive ? "Turn the system on first" : undefined}
            className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-all"
          >
            {running ? "Running…" : "Run Now"}
          </button>
          {saved && <span className="text-xs font-bold text-[#1cac78]">Saved ✓</span>}
        </div>
      </div>

      <div className="mt-8">
        <h2 className="text-sm font-black text-slate-800 dark:text-white mb-3">Recently Gifted</h2>
        {!grants ? (
          <SkeletonList rows={3} />
        ) : grantsError ? (
          <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
            <p className="text-xs text-red-600 dark:text-red-400">{grantsError}</p>
            <button type="button" onClick={loadGrants} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
          </div>
        ) : grants.length === 0 ? (
          <p className="text-sm text-slate-400">No one has been gifted a membership yet.</p>
        ) : (
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
            {grants.map((g) => (
              <div key={g.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="font-bold text-slate-800 dark:text-white truncate">{g.user.name}</p>
                  <p className="text-xs text-slate-400 truncate">{g.user.email}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-300 capitalize">
                    {PLAN_LABEL[g.planId as PlanId] ?? g.planId} · {g.role}
                  </p>
                  <p className="text-[11px] text-slate-400">{fmtDateTime(g.grantedAt)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
