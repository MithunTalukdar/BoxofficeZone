"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useUser } from "@/context/UserContext";
import { SkeletonList } from "./Skeleton";

type PlanId = "pro" | "premium";
type Role = "creator" | "organizer";
type StreamingPlanId = "basic" | "standard" | "premium";

type PriceRow = { monthly: number; annual: number };
type MembershipPricing = Record<PlanId, PriceRow>;
type MembershipCustomized = Record<Role, Record<PlanId, boolean>>;
type StreamingPricing = Record<StreamingPlanId, { name: string; price: number; storageGB: number; features: string }>;
type StreamingCustomized = Record<StreamingPlanId, boolean>;
type PlanLimits = {
  festivalsPerYearStandard: number;
  festivalsPerYearPro: number;
  festivalsPerYearPremium: number;
};
type CommercialPolicy = {
  ticketNonProtectedRefundPct: number;
  submissionNonProtectedRefundPct: number;
  ticketNonProtectedWindowHours: number;
  ticketProtectedWindowDaysBeforeEvent: number;
  ticketNonProtectedProcessingFeePct: number;
  accountDeletionGraceDays: number;
  builtInDefaults?: Omit<CommercialPolicy, "builtInDefaults">;
};

const PLAN_LABEL: Record<PlanId, string> = { pro: "Pro", premium: "Premium" };
const ROLE_LABEL: Record<Role, string> = { creator: "Creator", organizer: "Organizer" };
const STREAMING_PLAN_ORDER: StreamingPlanId[] = ["basic", "standard", "premium"];

const inputCls =
  "w-24 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";
const labelCls = "block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wide";

function MembershipPlanCard({
  role,
  planId,
  value,
  defaultValue,
  customized,
  onSaved,
}: {
  role: Role;
  planId: PlanId;
  value: PriceRow;
  defaultValue?: PriceRow;
  customized: boolean;
  onSaved: (prices: MembershipPricing, customFlags: Record<PlanId, boolean>) => void;
}) {
  const [monthly, setMonthly] = useState(String(value.monthly));
  const [annual, setAnnual] = useState(String(value.annual));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const dirty = Number(monthly) !== value.monthly || Number(annual) !== value.annual;

  const handleSave = async () => {
    const m = Number(monthly);
    const a = Number(annual);
    if (!Number.isFinite(m) || m < 0 || m > 100_000 || !Number.isFinite(a) || a < 0 || a > 100_000) {
      setError("Enter valid prices from 0 to 100,000.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/v1/admin/pricing/membership", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, planId, monthly: m, annual: a }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data) {
        onSaved(json.data, json.customized ?? { pro: false, premium: false });
        setSaved(true);
        setTimeout(() => setSaved(false), 1500);
      } else {
        setError(json?.error?.message ?? "Something went wrong.");
      }
    } catch {
      setError("Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/v1/admin/pricing/membership", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, planId }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data) {
        onSaved(json.data, json.customized ?? { pro: false, premium: false });
        setSaved(true);
        setTimeout(() => setSaved(false), 1500);
      } else {
        setError(json?.error?.message ?? "Could not reset price.");
      }
    } catch {
      setError("Could not reset price.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-black text-slate-800 dark:text-white">{PLAN_LABEL[planId]}</p>
        <span
          className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${
            customized
              ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
              : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
          }`}
        >
          {customized ? "Custom override" : "Built-in default"}
        </span>
      </div>
      <div className="flex items-end gap-3 flex-wrap">
        <div>
          <label className={labelCls}>Monthly ($)</label>
          <input type="number" min="0" max="100000" step="0.01" className={inputCls} value={monthly} onChange={(e) => setMonthly(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Annual ($/mo)</label>
          <input type="number" min="0" max="100000" step="0.01" className={inputCls} value={annual} onChange={(e) => setAnnual(e.target.value)} />
        </div>
        <button
          onClick={handleSave}
          disabled={saving || !dirty}
          className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-50"
        >
          {saving ? "Saving…" : saved ? "Saved" : "Save"}
        </button>
        {customized && (
          <button
            type="button"
            onClick={handleReset}
            disabled={saving}
            className="px-3 py-2 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-red-300 hover:text-red-500 transition-all disabled:opacity-50"
          >
            Reset
          </button>
        )}
      </div>
      {defaultValue && (
        <p className="text-[11px] text-slate-400">
          Default: ${defaultValue.monthly.toFixed(2)}/mo · ${defaultValue.annual.toFixed(2)}/mo annual
        </p>
      )}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

function StreamingPlanCard({
  planId,
  def,
  defaultDef,
  customized,
  onSaved,
}: {
  planId: StreamingPlanId;
  def: StreamingPricing[StreamingPlanId];
  defaultDef?: StreamingPricing[StreamingPlanId];
  customized: boolean;
  onSaved: (plans: StreamingPricing, customFlags: StreamingCustomized) => void;
}) {
  const [price, setPrice] = useState(String(def.price));
  const [storageGB, setStorageGB] = useState(String(def.storageGB));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const dirty = Number(price) !== def.price || Number(storageGB) !== def.storageGB;

  const handleSave = async () => {
    const p = Number(price);
    const gb = Number(storageGB);
    if (!Number.isFinite(p) || p < 0 || p > 100_000) {
      setError("Enter a valid price from 0 to 100,000.");
      return;
    }
    if (!Number.isInteger(gb) || gb < 1 || gb > 100_000) {
      setError("Enter a valid storage amount (1–100,000 GB).");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/v1/admin/pricing/streaming-plan", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, price: p, storageGB: gb }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data) {
        onSaved(json.data, json.customized ?? { basic: false, standard: false, premium: false });
        setSaved(true);
        setTimeout(() => setSaved(false), 1500);
      } else {
        setError(json?.error?.message ?? "Something went wrong.");
      }
    } catch {
      setError("Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/v1/admin/pricing/streaming-plan", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data) {
        onSaved(json.data, json.customized ?? { basic: false, standard: false, premium: false });
        setSaved(true);
        setTimeout(() => setSaved(false), 1500);
      } else {
        setError(json?.error?.message ?? "Could not reset streaming plan.");
      }
    } catch {
      setError("Could not reset streaming plan.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-black text-slate-800 dark:text-white">{def.name}</p>
          <p className="text-xs text-slate-400 mt-0.5">{def.features}</p>
        </div>
        <span
          className={`shrink-0 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${
            customized
              ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
              : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
          }`}
        >
          {customized ? "Custom" : "Default"}
        </span>
      </div>
      <div className="flex items-end gap-3 flex-wrap">
        <div>
          <label className={labelCls}>Storage (GB)</label>
          <input type="number" min="1" max="100000" step="1" className={inputCls} value={storageGB} onChange={(e) => setStorageGB(e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Price ($)</label>
          <input type="number" min="0" max="100000" step="0.01" className={inputCls} value={price} onChange={(e) => setPrice(e.target.value)} />
        </div>
        <button
          onClick={handleSave}
          disabled={saving || !dirty}
          className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-50"
        >
          {saving ? "Saving…" : saved ? "Saved" : "Save"}
        </button>
        {customized && (
          <button
            type="button"
            onClick={handleReset}
            disabled={saving}
            className="px-3 py-2 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-red-300 hover:text-red-500 transition-all disabled:opacity-50"
          >
            Reset
          </button>
        )}
      </div>
      {defaultDef && (
        <p className="text-[11px] text-slate-400">
          Default: ${defaultDef.price.toFixed(2)} · {defaultDef.storageGB} GB
        </p>
      )}
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

function PlanLimitsSection({
  value,
  defaultLimits,
  onSaved,
}: {
  value: PlanLimits;
  defaultLimits?: PlanLimits;
  onSaved: (v: PlanLimits) => void;
}) {
  const [standard, setStandard] = useState(String(value.festivalsPerYearStandard));
  const [pro, setPro] = useState(String(value.festivalsPerYearPro));
  const [premium, setPremium] = useState(String(value.festivalsPerYearPremium));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const next: PlanLimits = {
    festivalsPerYearStandard: Number(standard),
    festivalsPerYearPro: Number(pro),
    festivalsPerYearPremium: Number(premium),
  };
  const dirty =
    next.festivalsPerYearStandard !== value.festivalsPerYearStandard ||
    next.festivalsPerYearPro !== value.festivalsPerYearPro ||
    next.festivalsPerYearPremium !== value.festivalsPerYearPremium;

  const handleSave = async (payload: PlanLimits) => {
    if ([payload.festivalsPerYearStandard, payload.festivalsPerYearPro, payload.festivalsPerYearPremium].some((n) => !Number.isInteger(n) || n < 0 || n > 999)) {
      setError("Enter whole numbers from 0 to 999 (0 = unlimited).");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/v1/admin/plan-limits", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data) {
        onSaved(json.data);
        setSaved(true);
        setTimeout(() => setSaved(false), 1500);
      } else {
        setError(json?.error?.message ?? "Something went wrong.");
      }
    } catch {
      setError("Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const field = (label: string, val: string, set: (s: string) => void) => (
    <div>
      <label className={labelCls}>{label}</label>
      <input type="number" min="0" max="999" step="1" className={inputCls} value={val} onChange={(e) => set(e.target.value)} />
    </div>
  );

  return (
    <div className="flex flex-col gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40">
      <div className="flex items-end gap-3 flex-wrap">
        {field("Standard", standard, setStandard)}
        {field("Pro", pro, setPro)}
        {field("Premium", premium, setPremium)}
        <button
          onClick={() => handleSave(next)}
          disabled={saving || !dirty}
          className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-50"
        >
          {saving ? "Saving…" : saved ? "Saved" : "Save"}
        </button>
        {defaultLimits && (
          <button
            type="button"
            onClick={() => handleSave(defaultLimits)}
            disabled={saving}
            className="px-3 py-2 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-red-300 hover:text-red-500 transition-all disabled:opacity-50"
          >
            Reset defaults
          </button>
        )}
      </div>
      <p className="text-[11px] text-slate-400">
        Festivals an organizer can create or start per calendar year. <span className="font-bold">0 = unlimited.</span>
        {defaultLimits ? ` Default: Standard ${defaultLimits.festivalsPerYearStandard}, Pro ${defaultLimits.festivalsPerYearPro}, Premium ${defaultLimits.festivalsPerYearPremium} (unlimited).` : ""}
      </p>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}

function SuperAdminPolicySection() {
  const [policy, setPolicy] = useState<CommercialPolicy | null>(null);
  const [form, setForm] = useState<Record<keyof Omit<CommercialPolicy, "builtInDefaults">, string> | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const applyPolicy = (data: CommercialPolicy) => {
    setPolicy(data);
    setForm({
      accountDeletionGraceDays: String(data.accountDeletionGraceDays),
      ticketNonProtectedWindowHours: String(data.ticketNonProtectedWindowHours),
      ticketProtectedWindowDaysBeforeEvent: String(data.ticketProtectedWindowDaysBeforeEvent),
      ticketNonProtectedProcessingFeePct: String(data.ticketNonProtectedProcessingFeePct),
      ticketNonProtectedRefundPct: String(data.ticketNonProtectedRefundPct),
      submissionNonProtectedRefundPct: String(data.submissionNonProtectedRefundPct),
    });
  };

  const loadPolicies = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/admin/policies")
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (ok && json?.data) {
          applyPolicy(json.data);
        } else {
          setLoadError(json?.error?.message ?? "Could not load platform policies.");
        }
      })
      .catch(() => setLoadError("Could not load platform policies."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(loadPolicies, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const savePolicies = async (payload: Omit<CommercialPolicy, "builtInDefaults">) => {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/v1/admin/policies", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data) {
        applyPolicy(json.data);
        setSaved(true);
        setTimeout(() => setSaved(false), 1500);
      } else {
        setError(json?.error?.message ?? "Could not save policies.");
      }
    } catch {
      setError("Could not save policies.");
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = () => {
    if (!form) return;
    const payload = {
      accountDeletionGraceDays: Number(form.accountDeletionGraceDays),
      ticketNonProtectedWindowHours: Number(form.ticketNonProtectedWindowHours),
      ticketProtectedWindowDaysBeforeEvent: Number(form.ticketProtectedWindowDaysBeforeEvent),
      ticketNonProtectedProcessingFeePct: Number(form.ticketNonProtectedProcessingFeePct),
      ticketNonProtectedRefundPct: Number(form.ticketNonProtectedRefundPct),
      submissionNonProtectedRefundPct: Number(form.submissionNonProtectedRefundPct),
    };
    if (!Number.isInteger(payload.accountDeletionGraceDays) || payload.accountDeletionGraceDays < 1 || payload.accountDeletionGraceDays > 365) {
      setError("Account deletion grace period must be a whole number from 1 to 365 days.");
      return;
    }
    if (!Number.isInteger(payload.ticketNonProtectedWindowHours) || payload.ticketNonProtectedWindowHours < 0 || payload.ticketNonProtectedWindowHours > 8760) {
      setError("Unprotected cancellation window must be a whole number from 0 to 8,760 hours.");
      return;
    }
    if (!Number.isInteger(payload.ticketProtectedWindowDaysBeforeEvent) || payload.ticketProtectedWindowDaysBeforeEvent < 0 || payload.ticketProtectedWindowDaysBeforeEvent > 365) {
      setError("Protected cancellation window must be a whole number from 0 to 365 days.");
      return;
    }
    if (
      [payload.ticketNonProtectedProcessingFeePct, payload.ticketNonProtectedRefundPct, payload.submissionNonProtectedRefundPct].some(
        (n) => !Number.isFinite(n) || n < 0 || n > 100,
      )
    ) {
      setError("Percentages must be between 0 and 100.");
      return;
    }
    void savePolicies(payload);
  };

  const dirty =
    !!policy &&
    !!form &&
    (Number(form.accountDeletionGraceDays) !== policy.accountDeletionGraceDays ||
      Number(form.ticketNonProtectedWindowHours) !== policy.ticketNonProtectedWindowHours ||
      Number(form.ticketProtectedWindowDaysBeforeEvent) !== policy.ticketProtectedWindowDaysBeforeEvent ||
      Number(form.ticketNonProtectedProcessingFeePct) !== policy.ticketNonProtectedProcessingFeePct ||
      Number(form.ticketNonProtectedRefundPct) !== policy.ticketNonProtectedRefundPct ||
      Number(form.submissionNonProtectedRefundPct) !== policy.submissionNonProtectedRefundPct);

  const quickLinks = [
    { href: "/admin?section=ticket-fees", label: "Ticket Fees" },
    { href: "/admin?section=submission-fees", label: "Submission Fees" },
    { href: "/admin?section=payment-processing", label: "Payment Processing" },
    { href: "/admin?section=protection-fees", label: "Protection Fees" },
    { href: "/admin?section=plan-comparison", label: "Plan Access Rules" },
    { href: "/admin?section=invite-credits", label: "Invite Credits" },
  ];

  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-base font-black text-slate-900 dark:text-white">Super Admin Commercial &amp; Retention Policies</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Control refund windows, unprotected processing fee, partial refund percentages, and account deletion grace period live. Every change is audit-logged.
          </p>
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full bg-primary/10 text-primary">
          Super Admin only
        </span>
      </div>

      {loading ? (
        <SkeletonList rows={3} />
      ) : loadError || !policy || !form ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Policies could not be loaded."}</p>
          <button
            type="button"
            onClick={loadPolicies}
            className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-100/60 transition-all"
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Account Deletion Grace (days)</label>
              <input
                type="number"
                min="1"
                max="365"
                step="1"
                className={inputCls}
                value={form.accountDeletionGraceDays}
                onChange={(e) => setForm({ ...form, accountDeletionGraceDays: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Unprotected Ticket Window (hrs)</label>
              <input
                type="number"
                min="0"
                max="8760"
                step="1"
                className={inputCls}
                value={form.ticketNonProtectedWindowHours}
                onChange={(e) => setForm({ ...form, ticketNonProtectedWindowHours: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Protected Window (days pre-event)</label>
              <input
                type="number"
                min="0"
                max="365"
                step="1"
                className={inputCls}
                value={form.ticketProtectedWindowDaysBeforeEvent}
                onChange={(e) => setForm({ ...form, ticketProtectedWindowDaysBeforeEvent: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Unprotected Ticket Fee (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                className={inputCls}
                value={form.ticketNonProtectedProcessingFeePct}
                onChange={(e) => setForm({ ...form, ticketNonProtectedProcessingFeePct: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Unprotected Ticket Refund (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                className={inputCls}
                value={form.ticketNonProtectedRefundPct}
                onChange={(e) => setForm({ ...form, ticketNonProtectedRefundPct: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Unprotected Submission Refund (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                className={inputCls}
                value={form.submissionNonProtectedRefundPct}
                onChange={(e) => setForm({ ...form, submissionNonProtectedRefundPct: e.target.value })}
              />
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving || !dirty}
              className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-50"
            >
              {saving ? "Saving…" : saved ? "Saved" : "Save Policies"}
            </button>
            {policy.builtInDefaults && (
              <button
                type="button"
                onClick={() => void savePolicies(policy.builtInDefaults!)}
                disabled={saving}
                className="px-3 py-2 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-red-300 hover:text-red-500 transition-all disabled:opacity-50"
              >
                Reset defaults
              </button>
            )}
            <p className="text-[11px] text-slate-400">
              Current: Deletion {policy.accountDeletionGraceDays}d · Ticket {policy.ticketNonProtectedWindowHours}h / {policy.ticketProtectedWindowDaysBeforeEvent}d pre-event / {policy.ticketNonProtectedProcessingFeePct}% fee / {policy.ticketNonProtectedRefundPct}% refund · Submission {policy.submissionNonProtectedRefundPct}% refund
            </p>
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 mr-1">Related controls:</span>
            {quickLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-[11px] font-semibold px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary hover:text-primary transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

export default function AdminPricingPanel() {
  const { user } = useUser();
  const [membership, setMembership] = useState<Record<Role, MembershipPricing> | null>(null);
  const [membershipDefaults, setMembershipDefaults] = useState<MembershipPricing | null>(null);
  const [membershipCustom, setMembershipCustom] = useState<MembershipCustomized>({
    creator: { pro: false, premium: false },
    organizer: { pro: false, premium: false },
  });
  const [streaming, setStreaming] = useState<StreamingPricing | null>(null);
  const [streamingDefaults, setStreamingDefaults] = useState<StreamingPricing | null>(null);
  const [streamingCustom, setStreamingCustom] = useState<StreamingCustomized>({ basic: false, standard: false, premium: false });
  const [planLimits, setPlanLimits] = useState<PlanLimits | null>(null);
  const [limitDefaults, setLimitDefaults] = useState<PlanLimits | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const load = () => {
    setLoading(true);
    setLoadError("");
    Promise.all([
      fetch("/api/v1/admin/pricing/membership").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/v1/admin/pricing/streaming-plan").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/v1/admin/plan-limits").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([membershipJson, streamingJson, planLimitsJson]) => {
        if (!membershipJson?.data || !streamingJson?.data || !planLimitsJson?.data) {
          setLoadError("Could not load pricing settings. Please retry.");
          return;
        }
        setMembership({ creator: membershipJson.data.creator, organizer: membershipJson.data.organizer });
        setMembershipDefaults(membershipJson.data.builtInDefaults ?? null);
        if (membershipJson.data.customized) setMembershipCustom(membershipJson.data.customized);
        setStreaming(streamingJson.data);
        setStreamingDefaults(streamingJson.builtInDefaults ?? null);
        if (streamingJson.customized) setStreamingCustom(streamingJson.customized);
        setPlanLimits(planLimitsJson.data);
        setLimitDefaults(planLimitsJson.builtInDefaults ?? null);
      })
      .catch(() => setLoadError("Could not load pricing settings. Please retry."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-black text-slate-900 dark:text-white">Pricing &amp; Policies</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Set membership plan prices per account type (including bundled creator submission upgrade pricing), organizer screening plan prices, festival creation limits, and commercial policy rules.
        </p>
      </div>

      {loading ? (
        <SkeletonList rows={5} />
      ) : loadError || !membership || !streaming || !planLimits ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Pricing settings are unavailable."}</p>
          <button
            type="button"
            onClick={load}
            className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-100/60 transition-all"
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          <section className="space-y-4">
            <h2 className="text-base font-black text-slate-900 dark:text-white">Festival Creation Limits (Per Year)</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 -mt-2">How many festivals an organizer on each plan may create or start within a calendar year.</p>
            <PlanLimitsSection
              key={`${planLimits.festivalsPerYearStandard}-${planLimits.festivalsPerYearPro}-${planLimits.festivalsPerYearPremium}`}
              value={planLimits}
              defaultLimits={limitDefaults ?? undefined}
              onSaved={setPlanLimits}
            />
          </section>

          <section className="space-y-4">
            <h2 className="text-base font-black text-slate-900 dark:text-white">Membership Pricing</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 -mt-2">
              Creator and Organizer prices are independent — changing Creator monthly pricing also updates bundled submission-checkout upgrades automatically.
            </p>
            {(["creator", "organizer"] as Role[]).map((role) => (
              <div key={role} className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-widest text-slate-400">{ROLE_LABEL[role]}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(["pro", "premium"] as PlanId[]).map((planId) => {
                    const row = membership[role][planId];
                    const custom = membershipCustom[role]?.[planId] ?? false;
                    return (
                      <MembershipPlanCard
                        key={`${role}-${planId}-${row.monthly}-${row.annual}-${custom}`}
                        role={role}
                        planId={planId}
                        value={row}
                        defaultValue={membershipDefaults?.[planId]}
                        customized={custom}
                        onSaved={(prices, customFlags) => {
                          setMembership((prev) => (prev ? { ...prev, [role]: prices } : prev));
                          setMembershipCustom((prev) => ({ ...prev, [role]: customFlags }));
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </section>

          <section className="space-y-4">
            <h2 className="text-base font-black text-slate-900 dark:text-white">Screening Plan Pricing</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 -mt-2">Organizer-only — built-in-player streaming plans creators don&apos;t have access to.</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {STREAMING_PLAN_ORDER.map((planId) => {
                const def = streaming[planId];
                const custom = streamingCustom[planId] ?? false;
                return (
                  <StreamingPlanCard
                    key={`${planId}-${def.price}-${def.storageGB}-${custom}`}
                    planId={planId}
                    def={def}
                    defaultDef={streamingDefaults?.[planId]}
                    customized={custom}
                    onSaved={(plans, customFlags) => {
                      setStreaming(plans);
                      setStreamingCustom(customFlags);
                    }}
                  />
                );
              })}
            </div>
          </section>

          {user?.isSuperAdmin && <SuperAdminPolicySection />}
        </>
      )}
    </div>
  );
}
