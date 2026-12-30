"use client";

import { useEffect, useState } from "react";

export type FestivalFlag = "requireScreenerLink" | "autoConfirm" | "publicResults";

// One on/off switch for a festival setting, saved straight away through
// /api/v1/organizer/festivals/settings. Shown on the screen each setting
// belongs to (Online Screening, Festival Email Setup, Publish Results).
export default function FestivalFlagToggle({ flag, label, description }: { flag: FestivalFlag; label: string; description: string }) {
  const [value, setValue] = useState<boolean | null>(null);
  const [editable, setEditable] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const refresh = () => fetch("/api/v1/organizer/festivals/settings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (cancelled) return;
        setValue(typeof json?.data?.[flag] === "boolean" ? json.data[flag] : null);
        setEditable(json?.editable?.includes(flag) === true);
      })
      .catch(() => { if (!cancelled) setEditable(false); });
    void refresh();
    window.addEventListener("focus", refresh);
    return () => { cancelled = true; window.removeEventListener("focus", refresh); };
  }, [flag]);

  // No festival yet (or still loading): nothing to switch.
  if (value === null) return null;

  const toggle = async () => {
    if (saving || !editable) return;
    const next = !value;
    setValue(next);
    setSaving(true);
    setError(false);
    try {
      const res = await fetch("/api/v1/organizer/festivals/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [flag]: next }),
      });
      if (!res.ok) throw new Error("save failed");
    } catch {
      setValue(!next);
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-4 p-4 rounded-lg border border-slate-100 dark:border-slate-800/80 bg-slate-50/30 dark:bg-slate-900/20">
        <div>
          <p className="text-xs font-bold text-slate-800 dark:text-white">{label}</p>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{description}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={value}
          aria-label={label}
          onClick={toggle}
          disabled={saving || !editable}
          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 disabled:opacity-70 ${value ? "bg-[#1cac78]" : "bg-slate-200 dark:bg-slate-700"}`}
        >
          <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ${value ? "translate-x-4" : "translate-x-0"}`} />
        </button>
      </div>
      {error && <p className="text-[10px] font-bold text-[#e22635] mt-1">Couldn&apos;t save. Please try again.</p>}
    </div>
  );
}
