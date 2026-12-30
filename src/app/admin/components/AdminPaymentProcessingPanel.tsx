"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";

type ProcessingConfig = { enabled: boolean; pct: number; flat: number };
type OnDemandConfig = { enabled: boolean; feePct: number };

const inputCls =
  "w-28 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all disabled:opacity-50";
const labelCls = "block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wide";

// The per-transaction processor pass-through cost — fully independent card,
// state, and API route from the on-demand payout fee below. Turning one off
// never affects the other.
function PaymentProcessingCard() {
  const [saved, setSaved] = useState<ProcessingConfig | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [pct, setPct] = useState("");
  const [flat, setFlat] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/admin/finance/payment-processing")
      .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
      .then(({ ok, j }) => {
        if (!ok || !j?.data) {
          setLoadError(j?.error?.message ?? "Could not load payment processing settings.");
          return;
        }
        setSaved(j.data);
        setEnabled(j.data.enabled);
        setPct(String(j.data.pct));
        setFlat(String(j.data.flat));
      })
      .catch(() => setLoadError("Could not load payment processing settings."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, []);

  const dirty = !!saved && (enabled !== saved.enabled || Number(pct) !== saved.pct || Number(flat) !== saved.flat);

  const handleSave = async () => {
    const p = Number(pct);
    const f = Number(flat);
    if (!Number.isFinite(p) || p < 0 || p > 100 || !Number.isFinite(f) || f < 0) {
      setError("Enter a percentage between 0 and 100 and a non-negative flat charge.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/v1/admin/finance/payment-processing", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled, pct: p, flat: f }),
      });
      if (res.ok) {
        setSaved({ enabled, pct: p, flat: f });
        setSavedFlash(true);
        setTimeout(() => setSavedFlash(false), 1500);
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
    <div className="space-y-2">
      <div>
        <h2 className="text-base font-black text-slate-900 dark:text-white">Payment Processing</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          The payment-processor cost passed through to organizers on every paid transaction (ticket order or submission),
          on top of the BoxOfficeZone fee. Shown as its own line in the organizer&apos;s Finance Report.
        </p>
      </div>

      {loading ? (
        <SkeletonList rows={3} />
      ) : loadError || !saved ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3 max-w-md">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Settings unavailable."}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : (
        <div className="flex flex-col gap-5 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40 max-w-md">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-slate-800 dark:text-white">Charge a payment-processing fee</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {enabled ? "Organizers are charged the rate below on every paid transaction." : "Payment processing is free — organizers are not charged."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEnabled((v) => !v)}
              aria-pressed={enabled}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${enabled ? "bg-primary" : "bg-slate-300 dark:bg-slate-700"}`}
            >
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-200 ${enabled ? "left-[22px]" : "left-0.5"}`} />
            </button>
          </div>

          <div className="flex items-end gap-4">
            <div>
              <label className={labelCls}>Percentage (%)</label>
              <input type="number" min="0" max="100" step="0.1" className={inputCls} value={pct} onChange={(e) => setPct(e.target.value)} disabled={!enabled} />
            </div>
            <span className="pb-2 text-sm font-bold text-slate-400">+</span>
            <div>
              <label className={labelCls}>Flat per transaction ($)</label>
              <input type="number" min="0" step="0.01" className={inputCls} value={flat} onChange={(e) => setFlat(e.target.value)} disabled={!enabled} />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleSave}
              disabled={saving || !dirty}
              className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-50"
            >
              {saving ? "Saving…" : savedFlash ? "Saved" : "Save"}
            </button>
            <p className="text-[11px] text-slate-400">
              Current: {saved.enabled ? `${saved.pct}% + $${saved.flat.toFixed(2)} / transaction` : "Off (free)"}
            </p>
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>
      )}
    </div>
  );
}

// An organizer's self-service on-demand withdrawal fee — a fully separate
// setting (own toggle, own %, own route: /api/v1/admin/finance/on-demand-payout)
// from the processor pass-through cost above.
function OnDemandPayoutCard() {
  const [saved, setSaved] = useState<OnDemandConfig | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [feePct, setFeePct] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/admin/finance/on-demand-payout")
      .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
      .then(({ ok, j }) => {
        if (!ok || !j?.data) {
          setLoadError(j?.error?.message ?? "Could not load on-demand payout settings.");
          return;
        }
        setSaved(j.data);
        setEnabled(j.data.enabled);
        setFeePct(String(j.data.feePct));
      })
      .catch(() => setLoadError("Could not load on-demand payout settings."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, []);

  const dirty = !!saved && (enabled !== saved.enabled || Number(feePct) !== saved.feePct);

  const handleSave = async () => {
    const f = Number(feePct);
    if (!Number.isFinite(f) || f < 0 || f > 100) {
      setError("Enter an on-demand payout fee between 0 and 100.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/v1/admin/finance/on-demand-payout", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled, feePct: f }),
      });
      if (res.ok) {
        setSaved({ enabled, feePct: f });
        setSavedFlash(true);
        setTimeout(() => setSavedFlash(false), 1500);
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
    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
      <div className="pt-4">
        <h2 className="text-base font-black text-slate-900 dark:text-white">On-Demand Payout Fee</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Deducted from an organizer&apos;s self-service on-demand withdrawal request. Independent of Payment Processing above —
          turning that off never affects this, and vice versa.
        </p>
      </div>

      {loading ? (
        <SkeletonList rows={2} />
      ) : loadError || !saved ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3 max-w-md">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Settings unavailable."}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : (
        <div className="flex flex-col gap-5 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40 max-w-md">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-slate-800 dark:text-white">Charge an on-demand payout fee</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {enabled ? "Organizers are charged the rate below on every on-demand withdrawal." : "On-demand payouts are free — organizers are not charged."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEnabled((v) => !v)}
              aria-pressed={enabled}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ${enabled ? "bg-primary" : "bg-slate-300 dark:bg-slate-700"}`}
            >
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-200 ${enabled ? "left-[22px]" : "left-0.5"}`} />
            </button>
          </div>

          <div>
            <label className={labelCls}>On-Demand Payout Fee (%)</label>
            <input type="number" min="0" max="100" step="0.1" className={inputCls} value={feePct} onChange={(e) => setFeePct(e.target.value)} disabled={!enabled} />
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleSave}
              disabled={saving || !dirty}
              className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-50"
            >
              {saving ? "Saving…" : savedFlash ? "Saved" : "Save"}
            </button>
            <p className="text-[11px] text-slate-400">
              Current: {saved.enabled ? `${saved.feePct}%` : "Off (free)"}
            </p>
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>
      )}
    </div>
  );
}

export default function AdminPaymentProcessingPanel() {
  return (
    <div className="space-y-6">
      <PaymentProcessingCard />
      <OnDemandPayoutCard />
    </div>
  );
}
