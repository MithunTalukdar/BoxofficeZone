"use client";

import { createPortal } from "react-dom";
import type { SubmissionFormAnswerSnapshot } from "@/lib/submission-form-config";

// Read-only Q&A view — used by creator/organizer/admin alike (see
// CoverLetterModal for the sibling pattern this mirrors). Answers are a
// snapshot taken at submit time (Submission.submissionFormAnswers), so this
// never needs a live join to the festival's current SubmissionForm.
export default function SubmissionFormAnswersModal({
  title,
  answers,
  onClose,
}: {
  title: string;
  answers: SubmissionFormAnswerSnapshot[];
  onClose: () => void;
}) {
  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg max-w-lg w-full shadow-2xl flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between shrink-0">
          <div className="min-w-0">
            <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wide">Submission Form</h3>
            <p className="text-xs text-slate-400 truncate mt-0.5">{title}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 shrink-0 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {answers.length > 0 ? (
            answers.map((a) => (
              <div key={a.id}>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400">{a.label}</p>
                <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed mt-0.5">
                  {a.type === "checkbox" ? a.answer.split("||").filter(Boolean).join(", ") : a.answer}
                </p>
              </div>
            ))
          ) : (
            <p className="text-sm text-slate-400 italic">No submission form answers on this entry.</p>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
