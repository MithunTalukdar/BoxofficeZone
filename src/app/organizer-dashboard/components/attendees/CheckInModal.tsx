"use client";

import { useState } from "react";

function IconX() {
  return (
    <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}
function IconSpinner() {
  return (
    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}
function IconMinus() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" d="M5 12h14" />
    </svg>
  );
}
function IconPlus() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" d="M12 5v14M5 12h14" />
    </svg>
  );
}
function IconUsers() {
  return (
    <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}
function IconCheckAll() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

export default function CheckInModal({
  open,
  onClose,
  buyerName,
  quantity,
  checkedInCount,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  buyerName: string;
  quantity: number;
  checkedInCount: number;
  onSave: (count: number) => Promise<void>;
}) {
  const [count, setCount] = useState(checkedInCount);
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const pct = quantity > 0 ? Math.round((count / quantity) * 100) : 0;
  const isFull = count >= quantity;

  const handleSave = async (value: number) => {
    setSaving(true);
    await onSave(value);
    setSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-xs bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-[fadeSlide_0.25s_ease_forwards]">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="min-w-0 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-accent flex items-center justify-center shrink-0">
              <IconUsers />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black text-slate-900 dark:text-white truncate">{buyerName}</h2>
              <p className="text-[10px] text-slate-400 -mt-0.5">Check In</p>
            </div>
          </div>
          <button onClick={onClose} className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            <IconX />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Counter */}
          <div className="text-center space-y-3">
            <p className="text-4xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight">
              {count}
              <span className="text-slate-300 dark:text-slate-600"> / </span>
              {quantity}
            </p>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Attendees Checked In</p>
            <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${isFull ? "bg-[#1cac78]" : "bg-primary"}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {/* Stepper */}
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => setCount((c) => Math.max(0, c - 1))}
              disabled={count <= 0}
              className="w-12 h-12 rounded-full border-2 border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-[#e22635]/50 hover:text-[#e22635] disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-slate-200 dark:disabled:hover:border-slate-700 disabled:hover:text-slate-600 transition-all"
            >
              <IconMinus />
            </button>
            <button
              type="button"
              onClick={() => setCount((c) => Math.min(quantity, c + 1))}
              disabled={count >= quantity}
              className="w-12 h-12 rounded-full border-2 border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-[#1cac78]/50 hover:text-[#1cac78] disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:border-slate-200 dark:disabled:hover:border-slate-700 disabled:hover:text-slate-600 transition-all"
            >
              <IconPlus />
            </button>
          </div>

          {/* Full button */}
          <button
            type="button"
            onClick={() => setCount(quantity)}
            disabled={isFull}
            className={`w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-black uppercase tracking-wide transition-all ${
              isFull
                ? "bg-[#1cac78]/10 text-[#1cac78] cursor-default"
                : "bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 hover:bg-[#1cac78]/10 hover:text-[#1cac78]"
            }`}
          >
            <IconCheckAll /> {isFull ? "All Checked In" : "Mark All Present"}
          </button>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => handleSave(count)}
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 btn-red text-sm py-3 disabled:opacity-60"
          >
            {saving ? <><IconSpinner /> Saving…</> : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
