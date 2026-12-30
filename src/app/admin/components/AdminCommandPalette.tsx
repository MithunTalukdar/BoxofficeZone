"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { AdminNavGroup } from "./navConfig";
import type { AdminNavSection } from "./types";

// A macOS Spotlight–style command palette for jumping straight to any admin
// page/setting by name — opened from the header search bar or ⌘K/Ctrl+K
// from anywhere in the console. `groups` should already be permission
// filtered (see AdminDashboardClient's `visibleNavGroups`) so a restricted
// admin never sees — or can jump to — a section their role can't view.
export default function AdminCommandPalette({
  open, onClose, groups, onSelect,
}: {
  open: boolean;
  onClose: () => void;
  groups: AdminNavGroup[];
  onSelect: (id: AdminNavSection) => void;
}) {
  const [query, setQuery] = useState("");
  const [highlighted, setHighlighted] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setQuery(""); // eslint-disable-line react-hooks/set-state-in-effect
      setHighlighted(0);
      // Let the modal mount before focusing.
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    type Row = { id: AdminNavSection; label: string; icon: React.ReactNode; groupLabel: string };
    const rows: Row[] = [];
    for (const group of groups) {
      const groupLabel = group.groupLabel ?? "General";
      for (const item of group.items) {
        if (item.label.toLowerCase().includes(q) || groupLabel.toLowerCase().includes(q)) {
          rows.push({ ...item, groupLabel });
        }
      }
    }
    // Exact/prefix label matches first, then everything else, alphabetical
    // within each bucket — so typing "wallet" surfaces "Wallet Management"
    // above a group merely named something containing "wallet".
    rows.sort((a, b) => {
      const aStarts = a.label.toLowerCase().startsWith(q) ? 0 : 1;
      const bStarts = b.label.toLowerCase().startsWith(q) ? 0 : 1;
      if (aStarts !== bStarts) return aStarts - bStarts;
      return a.label.localeCompare(b.label);
    });
    return rows.slice(0, 20);
  }, [query, groups]);

  useEffect(() => { setHighlighted(0); }, [query]); // eslint-disable-line react-hooks/set-state-in-effect

  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${highlighted}"]`)?.scrollIntoView({ block: "nearest" });
  }, [highlighted]);

  const choose = (id: AdminNavSection) => {
    onSelect(id);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { onClose(); return; }
    if (e.key === "ArrowDown") { e.preventDefault(); setHighlighted((i) => Math.min(i + 1, results.length - 1)); return; }
    if (e.key === "ArrowUp") { e.preventDefault(); setHighlighted((i) => Math.max(i - 1, 0)); return; }
    if (e.key === "Enter") {
      e.preventDefault();
      const pick = results[highlighted];
      if (pick) choose(pick.id);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[12vh] px-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={onClose} />
      <div
        className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <svg className="w-5 h-5 text-slate-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages, settings, anything…"
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          <kbd className="hidden sm:block text-[10px] font-bold text-slate-400 border border-slate-200 dark:border-slate-700 rounded px-1.5 py-0.5">esc</kbd>
        </div>

        <div ref={listRef} className="max-h-[50vh] overflow-y-auto py-2">
          {!query.trim() && (
            <p className="px-4 py-8 text-center text-xs text-slate-400">Start typing to jump to any page or setting.</p>
          )}
          {query.trim() && results.length === 0 && (
            <p className="px-4 py-8 text-center text-xs text-slate-400">No pages or settings match &quot;{query}&quot;.</p>
          )}
          {results.map((r, i) => (
            <button
              key={r.id}
              data-idx={i}
              onMouseEnter={() => setHighlighted(i)}
              onClick={() => choose(r.id)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${i === highlighted ? "bg-primary/10" : "hover:bg-slate-50 dark:hover:bg-slate-800/50"}`}
            >
              <span className={`shrink-0 ${i === highlighted ? "text-accent" : "text-slate-400"}`}>{r.icon}</span>
              <span className="flex-1 min-w-0">
                <span className={`block text-sm font-bold truncate ${i === highlighted ? "text-accent" : "text-slate-800 dark:text-slate-200"}`}>{r.label}</span>
                <span className="block text-[10px] text-slate-400 truncate">{r.groupLabel}</span>
              </span>
              {i === highlighted && (
                <kbd className="hidden sm:block text-[10px] font-bold text-accent/70 shrink-0">↵</kbd>
              )}
            </button>
          ))}
        </div>

        <div className="hidden sm:flex items-center gap-4 px-4 py-2 border-t border-slate-100 dark:border-slate-800 text-[10px] font-semibold text-slate-400">
          <span className="flex items-center gap-1"><kbd className="border border-slate-200 dark:border-slate-700 rounded px-1">↑</kbd><kbd className="border border-slate-200 dark:border-slate-700 rounded px-1">↓</kbd> navigate</span>
          <span className="flex items-center gap-1"><kbd className="border border-slate-200 dark:border-slate-700 rounded px-1">↵</kbd> select</span>
          <span className="flex items-center gap-1"><kbd className="border border-slate-200 dark:border-slate-700 rounded px-1">esc</kbd> close</span>
        </div>
      </div>
    </div>
  );
}
