"use client";

import { useState } from "react";

export const PLAN_OPTIONS = ["free", "pro", "premium"] as const;
export type Plan = typeof PLAN_OPTIONS[number];
export type MembershipDuration = "monthly" | "annual" | "custom";

// Shared UI for every admin membership tier picker (creator/organizer
// accounts in AdminMembershipEditor, per-festival badges in
// AdminFestivalMembershipEditor). Picking "free" submits immediately;
// picking "pro"/"premium" opens a duration prompt (1 month / 1 year / custom
// date) since every paid grant from the admin panel now expires for real
// instead of just overwriting a cached tier label forever. The actual
// persistence differs per caller (real MembershipSubscription vs a plain
// Festival.membership + .membershipExpiresAt pair), so it's injected via
// `onSubmit` rather than hardcoded here.
export default function MembershipDurationPicker({
  currentPlan,
  disabled,
  onSubmit,
  className,
}: {
  currentPlan: string;
  disabled?: boolean;
  onSubmit: (planId: Plan, opts?: { duration?: MembershipDuration; expiresAt?: string }) => Promise<{ ok: boolean; error?: string }>;
  className?: string;
}) {
  const [pendingPlan, setPendingPlan] = useState<Plan | null>(null);
  const [duration, setDuration] = useState<MembershipDuration>("monthly");
  const [customDate, setCustomDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (planId: Plan, opts?: { duration?: MembershipDuration; expiresAt?: string }) => {
    setBusy(true);
    setError("");
    try {
      const result = await onSubmit(planId, opts);
      if (!result.ok) {
        setError(result.error ?? "Couldn't update membership.");
        return;
      }
      setPendingPlan(null);
    } finally {
      setBusy(false);
    }
  };

  const handleSelect = (planId: Plan) => {
    if (planId === currentPlan) return;
    setError("");
    if (planId === "free") {
      submit("free");
      return;
    }
    setPendingPlan(planId);
    setDuration("monthly");
    setCustomDate("");
  };

  const confirmDuration = () => {
    if (!pendingPlan) return;
    if (duration === "custom") {
      if (!customDate) {
        setError("Pick an expiry date.");
        return;
      }
      submit(pendingPlan, { duration: "custom", expiresAt: new Date(customDate).toISOString() });
    } else {
      submit(pendingPlan, { duration });
    }
  };

  return (
    <div className={`relative inline-block ${className ?? ""}`}>
      <select
        value={currentPlan}
        disabled={disabled || busy}
        onChange={(e) => handleSelect(e.target.value as Plan)}
        className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1 text-xs font-bold capitalize disabled:opacity-50"
      >
        {PLAN_OPTIONS.map((m) => <option key={m} value={m}>{m}</option>)}
      </select>

      {pendingPlan && (
        <div className="absolute z-20 top-full left-0 mt-1.5 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg p-3 space-y-2.5">
          <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
            Grant <span className="capitalize">{pendingPlan}</span> for how long?
          </p>
          <div className="flex flex-col gap-1.5 text-xs text-slate-700 dark:text-slate-300">
            {(["monthly", "annual", "custom"] as const).map((d) => (
              <label key={d} className="flex items-center gap-2 cursor-pointer">
                <input type="radio" checked={duration === d} onChange={() => setDuration(d)} />
                <span>{d === "monthly" ? "1 Month" : d === "annual" ? "1 Year" : "Custom date"}</span>
              </label>
            ))}
          </div>
          {duration === "custom" && (
            <input
              type="date"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              min={new Date().toISOString().slice(0, 10)}
              className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1 text-xs"
            />
          )}
          {error && <p className="text-[11px] text-red-500">{error}</p>}
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => { setPendingPlan(null); setError(""); }}
              className="text-[11px] font-bold px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={confirmDuration}
              className="text-[11px] font-bold px-3 py-1 rounded-md bg-primary text-white hover:bg-primary/90 disabled:opacity-50"
            >
              {busy ? "Saving…" : "Confirm"}
            </button>
          </div>
        </div>
      )}
      {!pendingPlan && error && <p className="absolute top-full left-0 mt-1 text-[11px] text-red-500 whitespace-nowrap">{error}</p>}
    </div>
  );
}
