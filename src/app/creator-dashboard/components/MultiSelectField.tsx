"use client";

import { useState, useEffect, useRef } from "react";

function MultiSelectField({
  label,
  options,
  selected,
  onChange,
  otherValue,
  onOtherChange,
  placeholder = "Select...",
}: {
  label: string;
  options: string[];
  selected: string[];
  onChange: (v: string[]) => void;
  otherValue: string;
  onOtherChange: (v: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const toggle = (val: string) => {
    if (val === "Other") {
      // toggle Other
      if (selected.includes("Other")) {
        onChange(selected.filter(s => s !== "Other"));
        onOtherChange("");
      } else {
        onChange([...selected, "Other"]);
      }
      return;
    }
    onChange(selected.includes(val) ? selected.filter(s => s !== val) : [...selected, val]);
  };

  const removeTag = (val: string) => {
    onChange(selected.filter(s => s !== val));
    if (val === "Other") onOtherChange("");
  };

  const displaySelected = selected.map(s => (s === "Other" && otherValue ? otherValue : s));

  return (
    <div ref={ref} className="relative">
      <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">{label}</label>

      {/* Tag box / trigger */}
      <div
        onClick={() => setOpen(o => !o)}
        className="min-h-[42px] w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 flex flex-wrap gap-1.5 cursor-pointer focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20 transition-all"
      >
        {selected.length === 0 && (
          <span className="text-sm text-slate-400 self-center">{placeholder}</span>
        )}
        {selected.map(s => {
          const label = s === "Other" && otherValue ? otherValue : s;
          return (
            <span
              key={s}
              className="inline-flex items-center gap-1 bg-primary/10 text-accent dark:bg-primary/20 dark:text-[#60aee8] text-xs font-semibold px-2.5 py-1 rounded-full"
            >
              {label}
              <button
                type="button"
                onClick={e => { e.stopPropagation(); removeTag(s); }}
                className="hover:text-red-400 transition-colors"
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </span>
          );
        })}
        <svg className="w-4 h-4 text-slate-400 ml-auto self-center shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
      </div>

      {/* Dropdown */}
      {open && (
        <div className="absolute z-50 mt-1.5 w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden">
          <div className="max-h-52 overflow-y-auto p-1">
            {options.map(opt => (
              <button
                key={opt}
                type="button"
                onClick={() => toggle(opt)}
                className={`w-full text-left px-3.5 py-2 rounded-lg text-sm transition-colors flex items-center gap-2.5 ${selected.includes(opt)
                  ? "bg-primary/10 text-accent dark:bg-primary/20 dark:text-[#60aee8] font-semibold"
                  : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60"
                  }`}
              >
                <span className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${selected.includes(opt) ? "border-primary bg-primary" : "border-slate-300 dark:border-slate-600"
                  }`}>
                  {selected.includes(opt) && (
                    <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                  )}
                </span>
                {opt}
              </button>
            ))}
            {/* Other option */}
            <button
              type="button"
              onClick={() => toggle("Other")}
              className={`w-full text-left px-3.5 py-2 rounded-lg text-sm transition-colors flex items-center gap-2.5 ${selected.includes("Other")
                ? "bg-primary/10 text-accent dark:bg-primary/20 dark:text-[#60aee8] font-semibold"
                : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60"
                }`}
            >
              <span className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${selected.includes("Other") ? "border-primary bg-primary" : "border-slate-300 dark:border-slate-600"
                }`}>
                {selected.includes("Other") && (
                  <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                )}
              </span>
              Other
            </button>
          </div>
        </div>
      )}

      {/* Other freeform input */}
      {selected.includes("Other") && (
        <input
          type="text"
          value={otherValue}
          onChange={e => onOtherChange(e.target.value)}
          placeholder={`Custom ${label.toLowerCase()}...`}
          className="w-full mt-2 bg-slate-50 dark:bg-slate-800/60 border border-primary/40 dark:border-primary/30 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
          onClick={e => e.stopPropagation()}
        />
      )}
    </div>
  );
}


export default MultiSelectField;
