"use client";

import { usePanelRequest } from "@/hooks/usePanelRequest";

import { useState, useMemo, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SkeletonList } from "./Skeleton";

/* ── Types ───────────────────────────────────────────── */
type CodeType = "discount" | "entry-waiver" | "deadline-waiver";
type DiscountMode = "percentage" | "fixed";
type MaxUsesMode = "unlimited" | "limited";
type DiscountFor = "submission" | "ticket" | "both";

interface Code {
  id: string;
  codeType: CodeType;
  code: string;
  discountMode: DiscountMode;
  discountValue: string;
  alsoDeadlineWaiver: boolean;
  deadlineDays: string;
  maxUsesMode: MaxUsesMode;
  maxUses: string;
  expiryDate: string;
  discountFor: DiscountFor;
  active: boolean;
  uses: number;
  statusDisplay: string;
  created: string;
}

const BLANK: Omit<Code, "id" | "uses" | "statusDisplay" | "created"> = {
  codeType: "discount",
  code: "",
  discountMode: "percentage",
  discountValue: "",
  alsoDeadlineWaiver: false,
  deadlineDays: "7",
  maxUsesMode: "unlimited",
  maxUses: "0",
  expiryDate: "",
  discountFor: "submission",
  active: true,
};

/* ── API <-> UI mapping ─────────────────────────────── */
type ApiCode = {
  id: string; code: string; isDeadlineWaiver: boolean; uses: number; status: string; created: string;
  raw: { type: string; value: number; appliesTo: string; maxUses: number | null; expiryDate: string | null; isActive: boolean; extendDays: number | null; appliesToDeadlineLabel: string | null };
};

function fromApi(item: ApiCode): Code {
  const r = item.raw;
  const hasDiscountValue = r.value > 0;
  let codeType: CodeType;
  let alsoDeadlineWaiver = false;
  if (item.isDeadlineWaiver && !hasDiscountValue) {
    codeType = "deadline-waiver";
  } else {
    codeType = r.type === "percentage" && r.value === 100 ? "entry-waiver" : "discount";
    alsoDeadlineWaiver = item.isDeadlineWaiver && hasDiscountValue;
  }
  const discountFor: DiscountFor = r.appliesTo === "both" ? "both" : r.appliesTo === "tickets" ? "ticket" : "submission";
  return {
    id: item.id,
    codeType,
    code: item.code,
    discountMode: r.type === "fixed" ? "fixed" : "percentage",
    discountValue: hasDiscountValue ? String(r.value) : "",
    alsoDeadlineWaiver,
    deadlineDays: r.extendDays ? String(r.extendDays) : "7",
    maxUsesMode: r.maxUses ? "limited" : "unlimited",
    maxUses: r.maxUses ? String(r.maxUses) : "0",
    expiryDate: r.expiryDate ?? "",
    discountFor,
    active: r.isActive,
    uses: item.uses,
    statusDisplay: item.status,
    created: item.created,
  };
}

function toCreateBody(form: Omit<Code, "id" | "uses" | "statusDisplay" | "created">) {
  const isDeadlineType = form.codeType === "deadline-waiver";
  const isEntryWaiver = form.codeType === "entry-waiver";
  const isDeadlineWaiver = isDeadlineType || (!isDeadlineType && form.alsoDeadlineWaiver);
  return {
    code: form.code,
    type: isDeadlineType ? "percentage" : form.discountMode,
    value: isDeadlineType ? 0 : isEntryWaiver ? 100 : Number(form.discountValue) || 0,
    appliesTo: isDeadlineType ? "submissions" : form.discountFor === "both" ? "both" : form.discountFor === "ticket" ? "tickets" : "submissions",
    maxUses: form.maxUsesMode === "unlimited" ? undefined : Number(form.maxUses) || undefined,
    expiryDate: form.expiryDate,
    isDeadlineWaiver,
    extendDays: isDeadlineWaiver ? Number(form.deadlineDays) || 1 : undefined,
    appliesToDeadlineLabel: isDeadlineWaiver ? "Regular Deadline" : undefined,
  };
}

/* ── Helpers ─────────────────────────────────────────── */
const codeTypeLabel = (t: CodeType) =>
  t === "discount" ? "Discount" : t === "entry-waiver" ? "Entry Fee Waiver" : "Deadline Waiver";

const codeTypeBadge = (t: CodeType) => {
  if (t === "discount") return "bg-primary/10 text-accent border-primary/20";
  if (t === "entry-waiver") return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20";
  return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20";
};

const discountSummary = (c: Code) => {
  if (c.codeType === "entry-waiver") return "100% off (Free Entry)";
  if (c.codeType === "deadline-waiver") return `+${c.deadlineDays} days`;
  return c.discountMode === "percentage" ? `${c.discountValue}% off` : `$${c.discountValue} off`;
};

const fmtDate = (d: string) => {
  if (!d) return "—";
  const dt = new Date(d);
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

/* ── Toggle ──────────────────────────────────────────── */
function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative w-9 h-5 rounded-full transition-colors shrink-0 ${checked ? "bg-primary" : "bg-slate-200 dark:bg-slate-700"}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${checked ? "translate-x-4" : ""}`} />
    </button>
  );
}

/* ── Create / Edit Modal ─────────────────────────────── */
const TYPE_META = {
  discount: {
    label: "Discount",
    desc: "Reduce entry fees by a fixed amount or percentage.",
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a2 2 0 012-2z" /></svg>
    ),
    bg: "from-primary/20 to-primary/5",
    border: "border-primary",
    ring: "ring-primary/30",
    text: "text-accent",
    badge: "bg-primary/15 text-accent",
  },
  "entry-waiver": {
    label: "Entry Fee Waiver",
    desc: "Grant completely free entry to your festival.",
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
    ),
    bg: "from-emerald-500/20 to-emerald-500/5",
    border: "border-emerald-500",
    ring: "ring-emerald-500/30",
    text: "text-emerald-500",
    badge: "bg-emerald-500/15 text-emerald-500",
  },
  "deadline-waiver": {
    label: "Deadline Waiver",
    desc: "Allow late submissions past your final deadline.",
    icon: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
    ),
    bg: "from-amber-500/20 to-amber-500/5",
    border: "border-amber-500",
    ring: "ring-amber-500/30",
    text: "text-amber-500",
    badge: "bg-amber-500/15 text-amber-500",
  },
} as const;

function Field({ label, hint, required, children }: { label: React.ReactNode; hint?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-1 text-[10px] font-black text-slate-400 uppercase tracking-wider">
        {label}{required && <span className="text-red-500 normal-case text-xs">*</span>}
      </label>
      {children}
      {hint && <p className="text-[10px] text-slate-400">{hint}</p>}
    </div>
  );
}

const inputCls = "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed";

function CodeModal({
  initial, isEdit, isSaving, error, onSave, onClose,
}: {
  initial: Omit<Code, "id" | "uses" | "statusDisplay" | "created"> | null;
  isEdit: boolean;
  isSaving: boolean;
  error: string | null;
  onSave: (f: Omit<Code, "id" | "uses" | "statusDisplay" | "created">) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState<Omit<Code, "id" | "uses" | "statusDisplay" | "created">>(initial ?? { ...BLANK });
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm(p => ({ ...p, [k]: v }));
  const meta = TYPE_META[form.codeType];

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        initial={{ scale: 0.96, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0, y: 20 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        onClick={e => e.stopPropagation()}
        className="relative w-full max-w-4xl bg-white dark:bg-[#0d1117] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col"
        style={{ maxHeight: "90vh" }}
      >
        {/* ── Top bar ── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${meta.bg} flex items-center justify-center ${meta.text}`}>
              {meta.icon}
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">{isEdit ? "Edit Code" : "Create New Code"}</h3>
              <p className="text-[10px] text-slate-400">{meta.label} — {meta.desc}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-400">{form.active ? "Active" : "Paused"}</span>
              <Toggle checked={form.active} onChange={v => set("active", v)} />
            </div>
            <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        </div>

        {/* ── Body: two columns ── */}
        <div className="flex flex-1 overflow-y-auto sm:overflow-hidden flex-col sm:flex-row">

          {/* LEFT — code type selector + live preview */}
          <div className={`sm:w-64 shrink-0 bg-gradient-to-b ${meta.bg} border-b sm:border-b-0 sm:border-r border-slate-200 dark:border-slate-800/80 flex flex-col p-5 gap-4 transition-all duration-300`}>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Code Type</p>

            {(["discount", "entry-waiver", "deadline-waiver"] as CodeType[]).map(t => {
              const m = TYPE_META[t];
              const active = form.codeType === t;
              const disabled = isEdit && !active;
              return (
                <button
                  key={t}
                  onClick={() => !disabled && set("codeType", t)}
                  disabled={disabled}
                  className={`w-full text-left rounded-xl border-2 p-3.5 transition-all ${active ? `${m.border} bg-white dark:bg-slate-900 shadow-lg ring-4 ${m.ring}` : disabled ? "border-slate-200/30 dark:border-slate-700/30 bg-white/20 dark:bg-slate-900/10 opacity-35 cursor-not-allowed" : "border-slate-200/60 dark:border-slate-700/60 bg-white/40 dark:bg-slate-900/30 hover:bg-white/70 dark:hover:bg-slate-900/60"}`}
                >
                  <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${m.bg} flex items-center justify-center mb-2 ${m.text}`}>
                    {m.icon}
                  </div>
                  <p className={`text-xs font-black ${active ? m.text : "text-slate-700 dark:text-slate-200"}`}>{m.label}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">{m.desc}</p>
                </button>
              );
            })}

            {/* Live preview card */}
            <div className="mt-auto">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Preview</p>
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-3 space-y-2">
                <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black ${meta.badge}`}>
                  {meta.label}
                </div>
                <p className="font-mono font-black text-sm text-slate-900 dark:text-white truncate">
                  {form.code || <span className="text-slate-300 dark:text-slate-600 font-normal">YOUR CODE</span>}
                </p>
                <p className={`text-xs font-bold ${meta.text}`}>
                  {form.codeType === "entry-waiver" ? "Free Entry" : form.codeType === "deadline-waiver" ? `+${form.deadlineDays || "?"} days` : form.discountValue ? (form.discountMode === "percentage" ? `${form.discountValue}% off` : `$${form.discountValue} off`) : "—"}
                </p>
                <div className="flex items-center justify-between text-[9px] text-slate-400">
                  <span>{form.maxUsesMode === "unlimited" ? "Unlimited" : `0 / ${form.maxUses} uses`}</span>
                  <span className={`px-1.5 py-0.5 rounded-full font-black ${form.active ? "bg-emerald-500/10 text-emerald-500" : "bg-slate-200 dark:bg-slate-700 text-slate-400"}`}>{form.active ? "Active" : "Paused"}</span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT — form fields */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {isEdit && (
              <div className="flex items-start gap-2 bg-amber-50 dark:bg-amber-900/15 border border-amber-200 dark:border-amber-800/40 rounded-lg px-3 py-2.5">
                <svg className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                <p className="text-[10px] text-amber-700 dark:text-amber-400 leading-relaxed">Only the <span className="font-bold">Active</span> status and <span className="font-bold">Expiry Date</span> can be changed once a code is created. Delete and recreate the code to change other details.</p>
              </div>
            )}

            {/* Code */}
            <div className="grid grid-cols-1 gap-4">
              <Field label="Code" required hint="Alphanumeric only (A–Z, 0–9)">
                <input
                  type="text"
                  disabled={isEdit}
                  value={form.code}
                  onChange={e => set("code", e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                  placeholder="e.g. SDFF2026"
                  className={`${inputCls} font-mono font-black tracking-widest text-sm`}
                />
              </Field>
            </div>

            {/* Discount For */}
            {form.codeType !== "deadline-waiver" && (
              <Field label="This code is for" required>
                <div className="flex gap-2 flex-wrap">
                  {([
                    { key: "submission" as DiscountFor, label: "Submissions", icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" /></svg> },
                    { key: "ticket" as DiscountFor, label: "Tickets", icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" /></svg> },
                    { key: "both" as DiscountFor, label: "Both", icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> },
                  ]).map(({ key, label, icon }) => {
                    const on = form.discountFor === key;
                    const disabled = isEdit && !on;
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={disabled}
                        onClick={() => !disabled && set("discountFor", key)}
                        className={`flex-1 min-w-[110px] flex items-center gap-2 p-3 rounded-xl border-2 text-left transition-all ${on ? "border-primary bg-primary/8" : disabled ? "border-slate-200/40 dark:border-slate-700/40 opacity-30 cursor-not-allowed" : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"}`}
                      >
                        <span className={on ? "text-accent" : "text-slate-400"}>{icon}</span>
                        <p className={`text-xs font-bold ${on ? "text-accent" : "text-slate-700 dark:text-slate-200"}`}>{label}</p>
                        {on && (
                          <div className="ml-auto w-4 h-4 rounded-full bg-primary flex items-center justify-center shrink-0">
                            <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </Field>
            )}

            {/* Also a Deadline Waiver — only for discount/entry-waiver types */}
            {form.codeType !== "deadline-waiver" && (
              <button
                type="button"
                disabled={isEdit}
                onClick={() => !isEdit && set("alsoDeadlineWaiver", !form.alsoDeadlineWaiver)}
                className={`w-full flex items-start gap-3 p-3 rounded-xl border-2 text-left transition-all ${form.alsoDeadlineWaiver ? "border-amber-500 bg-amber-500/8" : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"} ${isEdit ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all ${form.alsoDeadlineWaiver ? "bg-amber-500 border-amber-500" : "border-slate-300 dark:border-slate-600"}`}>
                  {form.alsoDeadlineWaiver && <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-800 dark:text-white leading-tight">Also a Deadline Waiver</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Allows late submission past the deadline</p>
                </div>
              </button>
            )}

            {/* Deadline Extension */}
            {(form.codeType === "deadline-waiver" || form.alsoDeadlineWaiver) && (
              <Field label={<>Deadline Extension <span className="normal-case font-normal text-slate-400">(days after final deadline)</span></>} required>
                <input type="number" min="1" disabled={isEdit} value={form.deadlineDays} onChange={e => set("deadlineDays", e.target.value)}
                  className={`w-28 ${inputCls} font-bold text-center text-sm`} />
              </Field>
            )}

            <div className="border-t border-slate-100 dark:border-slate-800" />

            {/* Discount Amount */}
            {form.codeType === "discount" && (
              <Field label="Discount Amount" required>
                <div className="flex items-center gap-2">
                  <div className={`flex items-center gap-2 flex-1 rounded-lg border-2 px-3 py-2 transition-all ${form.discountMode === "fixed" ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700"} ${isEdit ? "opacity-50" : ""}`}
                    onClick={() => !isEdit && set("discountMode", "fixed")}>
                    <span className="text-sm font-black text-slate-400">$</span>
                    <input type="number" min="0" disabled={isEdit} value={form.discountMode === "fixed" ? form.discountValue : ""} onFocus={() => !isEdit && set("discountMode", "fixed")}
                      onChange={e => { set("discountMode", "fixed"); set("discountValue", e.target.value); }}
                      placeholder="0.00"
                      className="flex-1 bg-transparent text-sm font-bold text-slate-800 dark:text-white placeholder:text-slate-300 focus:outline-none disabled:cursor-not-allowed" />
                    <span className="text-[10px] text-slate-400 font-bold whitespace-nowrap">Fixed</span>
                  </div>
                  <span className="text-xs font-black text-slate-300 dark:text-slate-600">OR</span>
                  <div className={`flex items-center gap-2 flex-1 rounded-lg border-2 px-3 py-2 transition-all ${form.discountMode === "percentage" ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700"} ${isEdit ? "opacity-50" : ""}`}
                    onClick={() => !isEdit && set("discountMode", "percentage")}>
                    <input type="number" min="0" max="100" disabled={isEdit} value={form.discountMode === "percentage" ? form.discountValue : ""} onFocus={() => !isEdit && set("discountMode", "percentage")}
                      onChange={e => { set("discountMode", "percentage"); set("discountValue", e.target.value); }}
                      placeholder="0"
                      className="flex-1 bg-transparent text-sm font-bold text-slate-800 dark:text-white placeholder:text-slate-300 focus:outline-none disabled:cursor-not-allowed" />
                    <span className="text-sm font-black text-slate-400">%</span>
                    <span className="text-[10px] text-slate-400 font-bold whitespace-nowrap">off</span>
                  </div>
                </div>
              </Field>
            )}

            {/* Max uses */}
            <Field label="Maximum Uses" required>
              <div className="flex gap-2">
                <button type="button" disabled={isEdit} onClick={() => !isEdit && set("maxUsesMode", "unlimited")}
                  className={`flex-1 py-2.5 rounded-lg border-2 text-xs font-bold transition-all disabled:cursor-not-allowed ${form.maxUsesMode === "unlimited" ? "border-primary bg-primary/8 text-accent" : "border-slate-200 dark:border-slate-700 text-slate-500"} ${isEdit ? "opacity-50" : "hover:border-slate-300 dark:hover:border-slate-600"}`}>
                  ∞ Unlimited
                </button>
                <div className={`flex items-center gap-2 flex-1 rounded-lg border-2 px-3 transition-all ${form.maxUsesMode === "limited" ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700"} ${isEdit ? "opacity-50" : ""}`}
                  onClick={() => !isEdit && set("maxUsesMode", "limited")}>
                  <input type="number" min="1" disabled={isEdit} value={form.maxUses} onFocus={() => !isEdit && set("maxUsesMode", "limited")}
                    onChange={e => { set("maxUsesMode", "limited"); set("maxUses", e.target.value); }}
                    placeholder="e.g. 100"
                    className="flex-1 bg-transparent py-2.5 text-xs font-bold text-slate-800 dark:text-white placeholder:text-slate-300 focus:outline-none disabled:cursor-not-allowed" />
                  <span className="text-[10px] text-slate-400 font-bold">uses</span>
                </div>
              </div>
            </Field>

            {/* Expiry date — always editable, even after creation */}
            <Field label="Expiry Date" required>
              <input type="date" value={form.expiryDate} onChange={e => set("expiryDate", e.target.value)} className={inputCls} />
            </Field>

            {error && <p className="text-xs font-bold text-[#e22635]">{error}</p>}
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-slate-900/50">
          <p className="text-[10px] text-slate-400"><span className="text-red-500">*</span> Required fields</p>
          <div className="flex gap-3">
            <button onClick={onClose} disabled={isSaving} className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all disabled:opacity-60">Cancel</button>
            <button
              onClick={() => { if (form.code.trim() && form.expiryDate) onSave(form); }}
              disabled={isSaving}
              className="btn-red px-7 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 disabled:opacity-60"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
              {isSaving ? "Saving…" : isEdit ? "Save Changes" : "Save Code"}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/* ── Delete confirm ──────────────────────────────────── */
function DeleteConfirm({ code, isDeleting, onConfirm, onCancel }: { code: string; isDeleting: boolean; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onCancel} />
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={e => e.stopPropagation()}
        className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center shrink-0">
            <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">Delete Code</p>
            <p className="text-xs text-slate-400 mt-0.5">This will permanently remove <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{code}</span>.</p>
          </div>
        </div>
        <div className="flex gap-3 pt-1">
          <button onClick={onCancel} disabled={isDeleting} className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all disabled:opacity-60">Cancel</button>
          <button onClick={onConfirm} disabled={isDeleting} className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-sm font-bold hover:bg-red-600 transition-all disabled:opacity-60">{isDeleting ? "Deleting…" : "Delete"}</button>
        </div>
      </motion.div>
    </div>
  );
}

/* ── Main Panel ──────────────────────────────────────── */
export default function OrgDiscountWaiverPanel() {
  const [codes, setCodes] = useState<Code[]>([]);
  const [search, setSearch] = useState("");
  const [filterFor, setFilterFor] = useState<"all" | DiscountFor>("all");
  const [filterType, setFilterType] = useState<"all" | CodeType>("all");
  const [modalMode, setModalMode] = useState<null | "create" | Code>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Code | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [typeDropdownOpen, setTypeDropdownOpen] = useState(false);

  const { loading, failed: loadFailed, reload: loadCodes } = usePanelRequest("mount", async signal => {
    const res = await fetch("/api/v1/organizer/discount-codes", { signal });
    const json = await res.json().catch(() => ({ data: [] }));
    if (!res.ok) throw new Error("Dashboard data unavailable");
    if (signal.aborted) return;
    setCodes((json.data ?? []).map(fromApi));
  });



  const filtered = useMemo(() => {
    return codes.filter(c => {
      const q = search.toLowerCase();
      const matchSearch = !q || c.code.toLowerCase().includes(q);
      const matchFor = filterFor === "all" || c.discountFor === filterFor;
      const matchType = filterType === "all" || c.codeType === filterType;
      return matchSearch && matchFor && matchType;
    });
  }, [codes, search, filterFor, filterType]);

  const handleSave = async (form: Omit<Code, "id" | "uses" | "statusDisplay" | "created">) => {
    setIsSaving(true);
    setSaveError(null);
    try {
      if (modalMode === "create") {
        const res = await fetch("/api/v1/organizer/discount-codes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(toCreateBody(form)),
        });
        if (res.ok) {
          loadCodes();
          setModalMode(null);
        } else {
          const json = await res.json().catch(() => ({}));
          setSaveError(json.error?.message ?? "Failed to create code.");
        }
      } else if (modalMode && typeof modalMode === "object") {
        const res = await fetch(`/api/v1/organizer/discount-codes/${modalMode.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: form.active ? "active" : "paused", expiryDate: form.expiryDate }),
        });
        if (res.ok) {
          loadCodes();
          setModalMode(null);
        } else {
          const json = await res.json().catch(() => ({}));
          setSaveError(json.error?.message ?? "Failed to update code.");
        }
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (c: Code) => {
    setCodes(p => p.map(x => x.id === c.id ? { ...x, active: !x.active } : x));
    await fetch(`/api/v1/organizer/discount-codes/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: c.active ? "paused" : "active" }),
    }).catch(() => {});
    loadCodes();
  };

  const handleDelete = async (id: string) => {
    setIsDeleting(true);
    try {
      await fetch(`/api/v1/organizer/discount-codes/${id}`, { method: "DELETE" });
      loadCodes();
    } finally {
      setIsDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleCopy = (c: Code) => {
    navigator.clipboard.writeText(c.code);
    setCopiedId(c.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const submissionCount = codes.filter(c => c.discountFor === "submission" || c.discountFor === "both").length;
  const ticketCount = codes.filter(c => c.discountFor === "ticket" || c.discountFor === "both").length;

  if (loadFailed) return <div role="alert" className="glass rounded-xl p-5">Unable to load this section. <button className="font-bold underline" onClick={loadCodes}>Try again</button></div>;

  return (
    <div className="space-y-6">
      <div className="glass rounded-lg p-6">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white" style={{ fontVariantLigatures: "none" }}>Discount <span className="font-sans">&#38;</span> Waiver Codes</h2>
            <p className="text-sm text-slate-400 mt-0.5">Create and manage discount, entry waiver, and deadline waiver codes</p>
          </div>
          <button onClick={() => { setSaveError(null); setModalMode("create"); }} className="btn-red text-xs px-4 py-2.5 flex items-center gap-1.5 whitespace-nowrap">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
            Create New Code
          </button>
        </div>

        {/* Controls */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          {/* Search */}
          <div className="relative flex-1">
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by code…"
              className="w-full bg-slate-50/50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 rounded-lg pl-9 pr-8 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
            />
            <svg className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            {search && <button onClick={() => setSearch("")} className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg></button>}
          </div>

          {/* For filter */}
          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            {([
              { key: "all", label: "All", count: codes.length },
              { key: "submission", label: "Submission", count: submissionCount },
              { key: "ticket", label: "Ticket", count: ticketCount },
            ] as const).map(f => (
              <button key={f.key} onClick={() => setFilterFor(f.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 ${filterFor === f.key ? "bg-primary text-white border-primary" : "border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:border-primary/40 hover:text-accent"}`}>
                {f.label}
                <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-black ${filterFor === f.key ? "bg-white/20 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-400"}`}>{f.count}</span>
              </button>
            ))}
          </div>

          {/* Type filter */}
          <div className="relative shrink-0">
            <button
              onClick={() => setTypeDropdownOpen(p => !p)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40 text-xs font-bold text-slate-700 dark:text-slate-300 hover:border-primary/40 transition-all"
            >
              {filterType === "all" ? "All Types" : codeTypeLabel(filterType)}
              <svg className={`w-3.5 h-3.5 text-slate-400 transition-transform ${typeDropdownOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
            </button>
            {typeDropdownOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setTypeDropdownOpen(false)} />
                <div className="absolute right-0 top-full mt-1.5 z-20 w-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden">
                  {([
                    { key: "all", label: "All Types" },
                    { key: "discount", label: "Discount" },
                    { key: "entry-waiver", label: "Entry Waiver" },
                    { key: "deadline-waiver", label: "Deadline Waiver" },
                  ] as const).map(f => (
                    <button
                      key={f.key}
                      onClick={() => { setFilterType(f.key); setTypeDropdownOpen(false); }}
                      className={`w-full text-left px-3.5 py-2.5 text-xs font-bold transition-all flex items-center justify-between ${filterType === f.key ? "bg-primary text-white" : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"}`}
                    >
                      {f.label}
                      {filterType === f.key && <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Code List */}
        <div className="space-y-2.5">
          {loading && <SkeletonList rows={3} />}

          {!loading && filtered.length === 0 && (
            <div className="py-14 text-center">
              <svg className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700 mb-3" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a2 2 0 012-2z" /></svg>
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">No codes found</p>
              <p className="text-xs text-slate-400 mt-1">Try adjusting your search or filters, or create a new code.</p>
            </div>
          )}

          {!loading && filtered.map(c => {
            const usedPct = c.maxUsesMode === "unlimited" ? 0 : Math.min(100, Math.round((c.uses / (Number(c.maxUses) || 1)) * 100));
            return (
              <div key={c.id} className={`flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl border transition-all group ${c.active ? "border-slate-100 dark:border-slate-800/80 bg-slate-50/20 dark:bg-slate-900/20 hover:border-primary/25" : "border-slate-100/60 dark:border-slate-800/40 bg-slate-50/10 dark:bg-slate-900/10 opacity-60 hover:opacity-80"}`}>

                {/* Icon */}
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${c.codeType === "discount" ? "bg-primary/10" : c.codeType === "entry-waiver" ? "bg-emerald-500/10" : "bg-amber-500/10"}`}>
                  {c.codeType === "discount" && <svg className="w-5 h-5 text-accent" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a2 2 0 012-2z" /></svg>}
                  {c.codeType === "entry-waiver" && <svg className="w-5 h-5 text-emerald-500" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
                  {c.codeType === "deadline-waiver" && <svg className="w-5 h-5 text-amber-500" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="font-mono font-black text-sm text-slate-900 dark:text-white tracking-wide">{c.code}</span>
                    <span className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${codeTypeBadge(c.codeType)}`}>{codeTypeLabel(c.codeType)}</span>
                    {c.alsoDeadlineWaiver && <span className="text-[9px] font-black px-2 py-0.5 rounded-full border bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20">+ Deadline Waiver</span>}
                    {c.codeType !== "deadline-waiver" && <span className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${c.discountFor === "ticket" ? "bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20" : c.discountFor === "both" ? "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20" : "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20"}`}>{c.discountFor === "submission" ? "Submission" : c.discountFor === "ticket" ? "Ticket" : "Both"}</span>}
                    {c.statusDisplay === "Expired" && <span className="text-[9px] font-black px-2 py-0.5 rounded-full border bg-red-500/10 text-red-500 border-red-500/20">Expired</span>}
                    {/* Copy button */}
                    <button onClick={() => handleCopy(c)} className="p-0.5 text-slate-400 hover:text-accent transition-colors" title="Copy code">
                      {copiedId === c.id
                        ? <svg className="w-3.5 h-3.5 text-emerald-500" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                        : <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3" /></svg>
                      }
                    </button>
                  </div>
                  <div className="flex items-center gap-3 text-[10px] text-slate-400 flex-wrap">
                    <span className="font-bold text-slate-600 dark:text-slate-300">{discountSummary(c)}</span>
                    <span className="w-px h-3 bg-slate-200 dark:bg-slate-700" />
                    <span>Expires: <strong className="text-slate-600 dark:text-slate-300">{fmtDate(c.expiryDate)}</strong></span>
                    <span className="w-px h-3 bg-slate-200 dark:bg-slate-700" />
                    <span>Uses: <strong className="text-slate-600 dark:text-slate-300">{c.uses} / {c.maxUsesMode === "unlimited" ? "Unlimited" : c.maxUses}</strong></span>
                    <span className="w-px h-3 bg-slate-200 dark:bg-slate-700" />
                    <span>Created: <strong className="text-slate-600 dark:text-slate-300">{c.created}</strong></span>
                  </div>
                  {/* Usage bar */}
                  {c.maxUsesMode === "limited" && (
                    <div className="flex items-center gap-2 mt-2">
                      <div className="flex-1 max-w-32 h-1 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full transition-all ${usedPct >= 100 ? "bg-red-500" : usedPct >= 75 ? "bg-amber-500" : "bg-primary"}`} style={{ width: `${usedPct}%` }} />
                      </div>
                      <span className="text-[9px] font-bold text-slate-400">{usedPct}% used</span>
                    </div>
                  )}
                </div>

                {/* Right: active toggle + actions */}
                <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
                  {(c.codeType === "deadline-waiver" || c.alsoDeadlineWaiver) && (c.statusDisplay === "Pending Review" || c.statusDisplay === "Rejected") ? (
                    <div className="flex flex-col items-center gap-1" title={c.statusDisplay === "Pending Review" ? "Awaiting admin review — can't be toggled yet." : "This request was rejected by admin."}>
                      <span className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${c.statusDisplay === "Pending Review" ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20" : "bg-red-500/10 text-red-500 border-red-500/20"}`}>
                        {c.statusDisplay}
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-1">
                      <Toggle checked={c.active} onChange={() => handleToggleActive(c)} />
                      <span className={`text-[9px] font-black ${c.active ? "text-emerald-500" : "text-slate-400"}`}>{c.active ? "Active" : "Paused"}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => { setSaveError(null); setModalMode(c); }}
                      className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-primary/40 hover:text-accent hover:bg-primary/5 transition-all"
                      title="Edit"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                    </button>
                    <button
                      onClick={() => setDeleteTarget(c)}
                      className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-red-500/40 hover:text-red-500 hover:bg-red-500/5 transition-all"
                      title="Delete"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {modalMode !== null && (
          <CodeModal
            initial={modalMode === "create" ? null : { ...(modalMode as Code) }}
            isEdit={modalMode !== "create"}
            isSaving={isSaving}
            error={saveError}
            onSave={handleSave}
            onClose={() => setModalMode(null)}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {deleteTarget && (
          <DeleteConfirm
            code={deleteTarget.code}
            isDeleting={isDeleting}
            onConfirm={() => handleDelete(deleteTarget.id)}
            onCancel={() => setDeleteTarget(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
