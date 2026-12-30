"use client";

import PlanAccessEditor from "./PlanAccessEditor";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";

type Role = "creator" | "organizer";
type FeatureRow = { feature: string; standard: string; pro: string; premium: string };

const ROLE_LABEL: Record<Role, string> = { creator: "Creator", organizer: "Organizer" };

const inputCls =
  "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";
const labelCls = "block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wide";

function emptyRow(): FeatureRow {
  return { feature: "", standard: "", pro: "", premium: "" };
}

function IconButton({
  onClick,
  disabled,
  title,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all disabled:opacity-30 disabled:pointer-events-none"
    >
      {children}
    </button>
  );
}

type CardText = { free: string; pro: string; premium: string };
const CARD_PLANS: { id: keyof CardText; label: string; cls: string }[] = [
  { id: "free", label: "Standard", cls: "text-slate-500 dark:text-slate-400" },
  { id: "pro", label: "Pro", cls: "text-accent" },
  { id: "premium", label: "Premium", cls: "text-amber-500" },
];

// The bullet lists on each plan card ("What you'll unlock") — one benefit per line.
function PlanCardsEditor({ role }: { role: Role }) {
  const [text, setText] = useState<CardText | null>(null);
  const [serverText, setServerText] = useState<CardText | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const apply = (data: Record<keyof CardText, string[]>) => {
    const next = { free: data.free.join("\n"), pro: data.pro.join("\n"), premium: data.premium.join("\n") };
    setText(next);
    setServerText(next);
  };

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(() => {
      setText(null);
      setError("");
      fetch(`/api/v1/admin/plan-card-features?role=${role}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => { if (!cancelled && json?.data) apply(json.data); })
        .catch(() => { if (!cancelled) setError("Failed to load plan card details."); });
    }, 0);
    return () => { cancelled = true; clearTimeout(t); };
  }, [role]);

  const dirty = JSON.stringify(text) !== JSON.stringify(serverText);
  const lines = (v: string) => v.split("\n").map((l) => l.trim()).filter(Boolean);

  const handleSave = async () => {
    if (!text) return;
    const cards = { free: lines(text.free), pro: lines(text.pro), premium: lines(text.premium) };
    if (!cards.free.length || !cards.pro.length || !cards.premium.length) {
      setError("Each plan needs at least one benefit.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/v1/admin/plan-card-features", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, cards }),
      });
      if (res.ok) {
        apply((await res.json()).data);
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
    <div className="space-y-3 pt-2">
      <div>
        <h2 className="text-base font-black text-slate-900 dark:text-white">Plan Card Details</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          The benefits listed on each plan card of the upgrade page. One benefit per line.
        </p>
      </div>
      {!text ? (
        <SkeletonList rows={3} />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {CARD_PLANS.map((plan) => (
              <div key={plan.id}>
                <label className={`block text-[10px] font-black uppercase tracking-wide mb-1 ${plan.cls}`}>{plan.label}</label>
                <textarea
                  className={`${inputCls} min-h-[220px] leading-relaxed`}
                  value={text[plan.id]}
                  onChange={(e) => setText({ ...text, [plan.id]: e.target.value })}
                />
              </div>
            ))}
          </div>
          <div className="flex items-center justify-end gap-3">
            {error && <p className="text-xs text-red-500">{error}</p>}
            <button
              onClick={handleSave}
              disabled={saving || !dirty}
              className="px-5 py-2.5 rounded-lg text-sm font-bold text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-50"
            >
              {saving ? "Saving…" : saved ? "Saved" : "Save Plan Cards"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default function AdminPlanComparisonPanel({ canSetAccess }: { canSetAccess: boolean }) {
  const [role, setRole] = useState<Role>("organizer");
  const [rows, setRows] = useState<FeatureRow[] | null>(null);
  const [serverRows, setServerRows] = useState<FeatureRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const load = (r: Role) => {
    setLoading(true);
    setError("");
    fetch(`/api/v1/admin/plan-comparison?role=${r}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!Array.isArray(json?.data)) {
          setError("Failed to load feature comparison rows.");
          setRows(null);
          return;
        }
        const data: FeatureRow[] = json.data;
        setRows(data);
        setServerRows(data);
      })
      .catch(() => setError("Failed to load feature comparison rows."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(() => load(role), 0);
    return () => clearTimeout(t);
  }, [role]);

  const dirty = JSON.stringify(rows) !== JSON.stringify(serverRows);

  const updateRow = (index: number, patch: Partial<FeatureRow>) => {
    setRows((prev) => (prev ? prev.map((row, i) => (i === index ? { ...row, ...patch } : row)) : prev));
  };

  const addRow = () => {
    setRows((prev) => (prev ? [...prev, emptyRow()] : [emptyRow()]));
  };

  const removeRow = (index: number) => {
    setRows((prev) => (prev ? prev.filter((_, i) => i !== index) : prev));
  };

  const moveRow = (index: number, dir: -1 | 1) => {
    setRows((prev) => {
      if (!prev) return prev;
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleSave = async () => {
    if (!rows) return;
    const cleaned = rows.map((r) => ({
      feature: r.feature.trim(),
      standard: r.standard.trim(),
      pro: r.pro.trim(),
      premium: r.premium.trim(),
    }));
    if (cleaned.some((r) => !r.feature || !r.standard || !r.pro || !r.premium)) {
      setError("Every row needs a feature name and a value for all three plans.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/v1/admin/plan-comparison", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, rows: cleaned }),
      });
      if (res.ok) {
        const json = await res.json();
        setRows(json.data);
        setServerRows(json.data);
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
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">Plan Comparison</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Customize the &quot;Full Feature Comparison&quot; table shown on the upgrade page. Use{" "}
            <code className="text-[11px] px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800">Yes</code>,{" "}
            <code className="text-[11px] px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800">No</code>,{" "}
            <code className="text-[11px] px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800">Paid</code>, or{" "}
            <code className="text-[11px] px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800">Included</code> for icon/badge
            cells, or any free text (e.g. &quot;30 GB&quot;).
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0">
          {(["creator", "organizer"] as Role[]).map((r) => (
            <button
              key={r}
              onClick={() => setRole(r)}
              className={`px-4 py-2 text-xs font-bold transition-all ${
                role === r
                  ? "bg-primary text-white"
                  : "bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              {ROLE_LABEL[r]}
            </button>
          ))}
        </div>
      </div>

      {canSetAccess && <PlanAccessEditor key={role} role={role} />}
      {loading ? (
        <SkeletonList rows={6} />
      ) : !rows ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{error || "Feature comparison rows unavailable."}</p>
          <button type="button" onClick={() => load(role)} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800">
                  <th className="py-2.5 px-3 text-[10px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400 w-16">Order</th>
                  <th className="py-2.5 px-3 text-[10px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">Feature</th>
                  <th className="py-2.5 px-3 text-[10px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400 w-40">Standard</th>
                  <th className="py-2.5 px-3 text-[10px] font-black uppercase tracking-wide text-accent w-40">Pro</th>
                  <th className="py-2.5 px-3 text-[10px] font-black uppercase tracking-wide text-amber-500 w-40">Premium</th>
                  <th className="py-2.5 px-3 w-10" />
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i} className={i % 2 === 1 ? "bg-slate-50/60 dark:bg-slate-800/40" : ""}>
                    <td className="py-2 px-3 align-top">
                      <div className="flex items-center gap-0.5">
                        <IconButton onClick={() => moveRow(i, -1)} disabled={i === 0} title="Move up">
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
                          </svg>
                        </IconButton>
                        <IconButton onClick={() => moveRow(i, 1)} disabled={i === rows.length - 1} title="Move down">
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                          </svg>
                        </IconButton>
                      </div>
                    </td>
                    <td className="py-2 px-3 align-top">
                      <input
                        className={inputCls}
                        value={row.feature}
                        placeholder="Feature name"
                        onChange={(e) => updateRow(i, { feature: e.target.value })}
                      />
                    </td>
                    <td className="py-2 px-3 align-top">
                      <input
                        className={inputCls}
                        value={row.standard}
                        placeholder="e.g. Yes / No / Paid"
                        onChange={(e) => updateRow(i, { standard: e.target.value })}
                      />
                    </td>
                    <td className="py-2 px-3 align-top">
                      <input
                        className={inputCls}
                        value={row.pro}
                        placeholder="e.g. Yes / No / Paid"
                        onChange={(e) => updateRow(i, { pro: e.target.value })}
                      />
                    </td>
                    <td className="py-2 px-3 align-top">
                      <input
                        className={inputCls}
                        value={row.premium}
                        placeholder="e.g. Yes / No / Paid"
                        onChange={(e) => updateRow(i, { premium: e.target.value })}
                      />
                    </td>
                    <td className="py-2 px-3 align-top">
                      <IconButton onClick={() => removeRow(i)} title="Remove row">
                        <svg className="w-4 h-4 text-red-400 hover:text-red-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </IconButton>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-6 px-3 text-center text-xs text-slate-400">
                      No rows yet — add one below.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-3">
            <button
              onClick={addRow}
              className="px-4 py-2 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
            >
              + Add Row
            </button>
            <div className="flex items-center gap-3">
              {error && <p className="text-xs text-red-500">{error}</p>}
              <button
                onClick={handleSave}
                disabled={saving || !dirty}
                className="px-5 py-2.5 rounded-lg text-sm font-bold text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-50"
              >
                {saving ? "Saving…" : saved ? "Saved" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      <PlanCardsEditor role={role} />
    </div>
  );
}
