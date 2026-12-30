"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";

type LimitPlanId = "free" | "pro" | "premium";
type LimitRow = { monthly: number; annual: number };
type Limits = Record<LimitPlanId, LimitRow>;
type PackRow = { credits: number; monthlyPrice: number; annualPrice: number };

const LIMIT_PLAN_LABEL: Record<LimitPlanId, string> = { free: "Standard", pro: "Pro", premium: "Premium" };
const LIMIT_PLAN_ORDER: LimitPlanId[] = ["free", "pro", "premium"];

const inputCls =
  "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";
const labelCls = "block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wide";

function LimitCard({ planId, value, onSaved }: { planId: LimitPlanId; value: LimitRow; onSaved: (row: LimitRow) => void }) {
  const [monthly, setMonthly] = useState(String(value.monthly));
  const [annual, setAnnual] = useState(String(value.annual));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const dirty = Number(monthly) !== value.monthly || Number(annual) !== value.annual;

  const handleSave = async () => {
    const m = Number(monthly);
    const a = Number(annual);
    if (!Number.isInteger(m) || m < 0 || !Number.isInteger(a) || a < 0) {
      setError("Enter valid non-negative whole numbers.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/v1/admin/invite-credits/limits", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, monthly: m, annual: a }),
      });
      if (res.ok) {
        onSaved({ monthly: m, annual: a });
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
    <div className="flex flex-col gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40">
      <p className="text-sm font-black text-slate-800 dark:text-white">{LIMIT_PLAN_LABEL[planId]}</p>
      <div className="flex items-end gap-3 flex-wrap">
        <div>
          <label className={labelCls}>Credits / Month</label>
          <input type="number" min="0" step="1" className={inputCls + " w-28"} value={monthly} onChange={(e) => setMonthly(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Credits / Year</label>
          <input type="number" min="0" step="1" className={inputCls + " w-28"} value={annual} onChange={(e) => setAnnual(e.target.value)} />
        </div>
        <button
          onClick={handleSave}
          disabled={saving || !dirty}
          className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-50"
        >
          {saving ? "Saving…" : saved ? "Saved" : "Save"}
        </button>
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

function emptyPack(): PackRow {
  return { credits: 0, monthlyPrice: 0, annualPrice: 0 };
}

export default function AdminInviteCreditsPanel() {
  const [limits, setLimits] = useState<Limits | null>(null);
  const [packs, setPacks] = useState<PackRow[] | null>(null);
  const [serverPacks, setServerPacks] = useState<PackRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [packSaving, setPackSaving] = useState(false);
  const [packSaved, setPackSaved] = useState(false);
  const [packError, setPackError] = useState("");

  const load = () => {
    setLoading(true);
    setLoadError("");
    Promise.all([
      fetch("/api/v1/admin/invite-credits/limits").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/v1/admin/invite-credits/plans").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([limitsJson, plansJson]) => {
        if (!limitsJson?.data || !Array.isArray(plansJson?.data)) {
          setLoadError("Could not load invite credit settings. Please retry.");
          return;
        }
        setLimits(limitsJson.data);
        const p: PackRow[] = plansJson.data;
        setPacks(p);
        setServerPacks(p);
      })
      .catch(() => setLoadError("Could not load invite credit settings. Please retry."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, []);

  const packsDirty = JSON.stringify(packs) !== JSON.stringify(serverPacks);

  const updatePack = (index: number, patch: Partial<PackRow>) => {
    setPacks((prev) => (prev ? prev.map((p, i) => (i === index ? { ...p, ...patch } : p)) : prev));
  };
  const addPack = () => setPacks((prev) => (prev ? [...prev, emptyPack()] : [emptyPack()]));
  const removePack = (index: number) => setPacks((prev) => (prev ? prev.filter((_, i) => i !== index) : prev));
  const movePack = (index: number, dir: -1 | 1) => {
    setPacks((prev) => {
      if (!prev) return prev;
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleSavePacks = async () => {
    if (!packs) return;
    if (packs.some((p) => !Number.isFinite(p.credits) || p.credits <= 0 || p.monthlyPrice < 0 || p.annualPrice < 0)) {
      setPackError("Every pack needs a positive credit amount and non-negative prices.");
      return;
    }
    setPackSaving(true);
    setPackError("");
    try {
      const res = await fetch("/api/v1/admin/invite-credits/plans", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plans: packs }),
      });
      if (res.ok) {
        const json = await res.json();
        setPacks(json.data);
        setServerPacks(json.data);
        setPackSaved(true);
        setTimeout(() => setPackSaved(false), 1500);
      } else {
        const json = await res.json().catch(() => null);
        setPackError(json?.error?.message ?? "Something went wrong.");
      }
    } catch {
      setPackError("Something went wrong.");
    } finally {
      setPackSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-black text-slate-900 dark:text-white">Invite Credits</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage Submitter Invite Credits — how many free invites each membership tier gets per billing window, and the
          purchasable credit pack pricing (1 credit = 1 project invite).
        </p>
      </div>

      {loading ? (
        <SkeletonList rows={6} />
      ) : loadError || !limits || !packs ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Invite credit settings unavailable."}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : (
        <>
          <section className="space-y-4">
            <h2 className="text-base font-black text-slate-900 dark:text-white">Membership Invite Grants</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 -mt-2">
              Free invites included per plan for the current billing window (trailing 30 days for monthly, 365 for annual).
              Standard defaults to 0 — those organizers must buy credits.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {LIMIT_PLAN_ORDER.map((planId) => (
                <LimitCard
                  key={planId}
                  planId={planId}
                  value={limits[planId]}
                  onSaved={(row) => setLimits((prev) => (prev ? { ...prev, [planId]: row } : prev))}
                />
              ))}
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="text-base font-black text-slate-900 dark:text-white">Credit Pack Pricing</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 -mt-2">
              Purchasable by any organizer regardless of plan. Monthly price grants 30-day validity, Yearly grants 1-year
              validity.
            </p>

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
              <table className="w-full text-left border-collapse min-w-[560px]">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800">
                    <th className="py-2.5 px-3 text-[10px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400 w-16">Order</th>
                    <th className="py-2.5 px-3 text-[10px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">Credits</th>
                    <th className="py-2.5 px-3 text-[10px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">Monthly Price ($)</th>
                    <th className="py-2.5 px-3 text-[10px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">Yearly Price ($)</th>
                    <th className="py-2.5 px-3 w-10" />
                  </tr>
                </thead>
                <tbody>
                  {packs.map((p, i) => (
                    <tr key={i} className={i % 2 === 1 ? "bg-slate-50/60 dark:bg-slate-800/40" : ""}>
                      <td className="py-2 px-3 align-top">
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => movePack(i, -1)}
                            disabled={i === 0}
                            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all disabled:opacity-30"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" /></svg>
                          </button>
                          <button
                            type="button"
                            onClick={() => movePack(i, 1)}
                            disabled={i === packs.length - 1}
                            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all disabled:opacity-30"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                          </button>
                        </div>
                      </td>
                      <td className="py-2 px-3 align-top">
                        <input type="number" min="1" step="1" className={inputCls} value={p.credits} onChange={(e) => updatePack(i, { credits: Number(e.target.value) })} />
                      </td>
                      <td className="py-2 px-3 align-top">
                        <input type="number" min="0" step="0.01" className={inputCls} value={p.monthlyPrice} onChange={(e) => updatePack(i, { monthlyPrice: Number(e.target.value) })} />
                      </td>
                      <td className="py-2 px-3 align-top">
                        <input type="number" min="0" step="0.01" className={inputCls} value={p.annualPrice} onChange={(e) => updatePack(i, { annualPrice: Number(e.target.value) })} />
                      </td>
                      <td className="py-2 px-3 align-top">
                        <button type="button" onClick={() => removePack(i)} className="p-1.5 rounded-md text-red-400 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                      </td>
                    </tr>
                  ))}
                  {packs.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 px-3 text-center text-xs text-slate-400">No packs yet — add one below.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-3">
              <button
                onClick={addPack}
                className="px-4 py-2 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
              >
                + Add Pack
              </button>
              <div className="flex items-center gap-3">
                {packError && <p className="text-xs text-red-500">{packError}</p>}
                <button
                  onClick={handleSavePacks}
                  disabled={packSaving || !packsDirty}
                  className="px-5 py-2.5 rounded-lg text-sm font-bold text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-50"
                >
                  {packSaving ? "Saving…" : packSaved ? "Saved" : "Save Changes"}
                </button>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
