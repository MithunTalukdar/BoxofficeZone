"use client";

import { useState } from "react";
import { createPortal } from "react-dom";

export type CoverLetterSaveResult = { ok: boolean; message?: string };

// Two modes in one component, switched purely on props:
//  - View-only (organizer/admin, or a creator who already wrote one):
//    pass `coverLetter` with no `onSave` — no submission has a way to edit a
//    cover letter once it exists, only the original author could ever add it.
//  - Add (creator, only when `coverLetter` is null): pass `onSave` — shows an
//    editable textarea instead of the empty state.
export default function CoverLetterModal({
  title,
  coverLetter,
  onClose,
  onSave,
}: {
  title: string;
  coverLetter: string | null;
  onClose: () => void;
  onSave?: (text: string) => Promise<CoverLetterSaveResult>;
}) {
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (typeof document === "undefined") return null;

  const handleSave = async () => {
    if (!draft.trim() || !onSave || saving) return;
    setSaving(true);
    setError("");
    const result = await onSave(draft.trim());
    setSaving(false);
    if (!result.ok) {
      setError(result.message ?? "Couldn't save your cover letter — try again.");
      return;
    }
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg max-w-lg w-full shadow-2xl flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between shrink-0">
          <div className="min-w-0">
            <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wide">Cover Letter</h3>
            <p className="text-xs text-slate-400 truncate mt-0.5">{title}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 shrink-0 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-5 overflow-y-auto">
          {coverLetter ? (
            <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">{coverLetter}</p>
          ) : onSave ? (
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Tell the programmers a little about your project
              </label>
              <textarea
                rows={6}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={2000}
                placeholder="Write your cover letter…"
                autoFocus
                className="w-full text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3.5 py-2.5 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
              />
              {error && <p className="text-xs font-semibold text-red-500">{error}</p>}
            </div>
          ) : (
            <p className="text-sm text-slate-400 italic">No cover letter was added for this submission.</p>
          )}
        </div>

        {!coverLetter && onSave && (
          <div className="flex items-center justify-end gap-3 p-5 pt-0 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="text-xs font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-2 bg-white dark:bg-slate-900 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!draft.trim() || saving}
              className="text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-colors rounded-lg px-5 py-2 shadow-sm disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save Cover Letter"}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
