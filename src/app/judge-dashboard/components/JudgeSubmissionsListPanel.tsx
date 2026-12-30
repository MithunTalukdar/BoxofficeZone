"use client";

import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/judgeDashboard";

export type JudgeSubmission = {
  id: string;
  projectTitle: string;
  synopsis: string | null;
  coverImage: string | null;
  mainProjectUrl: string | null;
  runtime: string | null;
  projectType: string | null;
  category: string;
  score: number | null;
  judgeFeedback: string | null;
  criteriaScores: Record<string, number> | null;
  recommendation: string | null;
  customAnswers: Record<string, string | string[]> | null;
  scoredAt: string | null;
  submissionStatus: string;
  selectionStatus: string;
  canViewProject: boolean;
  downloadAllowed: boolean;
  canChangeSelectionStatus: boolean;
  canChangeSubmissionStatus: boolean;
  canAddNotes: boolean;
};

export default function JudgeSubmissionsListPanel({ submissions, onSelect }: { submissions: JudgeSubmission[]; onSelect: (id: string) => void }) {
  const t = usePageDict(pageDictionaries);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">{t.list.heading}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{t.list.subheading}</p>
      </div>

      {submissions.length === 0 ? (
        <p className="text-sm text-slate-400">{t.list.empty}</p>
      ) : (
        <div className="space-y-3">
          {submissions.map((s) => (
            <button
              key={s.id}
              onClick={() => onSelect(s.id)}
              className="w-full text-left bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 flex items-center justify-between gap-4 hover:border-primary/40 transition-all"
            >
              <div className="min-w-0">
                <p className="font-bold text-slate-800 dark:text-white truncate">{s.projectTitle}</p>
                <p className="text-xs text-slate-400 mt-0.5">{s.category}{s.runtime ? ` · ${s.runtime}` : ""}</p>
              </div>
              {s.scoredAt ? (
                <span className="shrink-0 px-2.5 py-1 rounded-full bg-[#1cac78]/10 text-[#1cac78] text-[10px] font-bold">{t.list.scoredLabel} {s.score}/10</span>
              ) : (
                <span className="shrink-0 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-600 text-[10px] font-bold">{t.list.notScored}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
