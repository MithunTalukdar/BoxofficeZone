"use client";

import { useEffect, useState } from "react";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/judgeDashboard";
import type { JudgeSubmission } from "./JudgeSubmissionsListPanel";
import { isSafeExternalUrl } from "@/lib/url-safety";
import { SELECTION_STATUSES, SUBMISSION_STATUSES } from "@/lib/submission-statuses";

type CustomQuestion = {
  id: string;
  question: string;
  type: "text" | "paragraph" | "checkbox" | "dropdown" | "yesno";
  options?: string[];
  required?: boolean;
};

type JudgingForm = {
  criteria: string[];
  showComments: boolean;
  showRecommendation: boolean;
  customQuestions: CustomQuestion[];
};

const RECOMMENDATION_OPTIONS = ["Decline", "Maybe", "Advance", "Outstanding"];

export default function JudgeScoreFormPanel({ submission, onBack, onSaved }: { submission: JudgeSubmission; onBack: () => void; onSaved: (updated: Partial<JudgeSubmission>) => void }) {
  const t = usePageDict(pageDictionaries);
  const [judgingForm, setJudgingForm] = useState<JudgingForm | null>(null);
  const [loadingForm, setLoadingForm] = useState(true);
  const [formError, setFormError] = useState("");
  const [criteriaScores, setCriteriaScores] = useState<Record<string, number>>((submission.criteriaScores as Record<string, number>) ?? {});
  const [recommendation, setRecommendation] = useState<string | null>(submission.recommendation ?? null);
  const [customAnswers, setCustomAnswers] = useState<Record<string, string | string[]>>((submission.customAnswers as Record<string, string | string[]>) ?? {});
  const [feedback, setFeedback] = useState(submission.judgeFeedback ?? "");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [selectionStatus, setSelectionStatus] = useState(submission.selectionStatus);
  const [submissionStatus, setSubmissionStatus] = useState(submission.submissionStatus);
  const [statusSaving, setStatusSaving] = useState<"selection" | "submission" | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  // Matches the server-side withdrawal lock in judge/submissions/[id]/{score,
  // selection-status,submission-status}/route.ts (mirrors the organizer-side
  // lock in OrgSubmissionsPanel.tsx) — a judge assigned before the withdrawal
  // shouldn't be able to score or re-status it after.
  const locked = submissionStatus === "Withdrawn";

  const loadForm = (id: string) => {
    setLoadingForm(true);
    setFormError("");
    fetch(`/api/v1/judge/judging-form?submissionId=${encodeURIComponent(id)}`)
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.data) throw new Error(json?.error?.message ?? "Couldn't load the judging form.");
        const form = json.data as JudgingForm;
        setJudgingForm(form);
        setCriteriaScores((prev) => {
          const next = { ...prev };
          for (const c of form.criteria) if (!(c in next)) next[c] = 5;
          return next;
        });
      })
      .catch((err) => {
        setJudgingForm(null);
        setFormError(err instanceof Error && err.message ? err.message : "Couldn't load the judging form. Please try again.");
      })
      .finally(() => setLoadingForm(false));
  };

  useEffect(() => {
    const t = setTimeout(() => { loadForm(submission.id); }, 0);
    return () => clearTimeout(t);
  }, [submission.id]);

  const setCustomAnswer = (id: string, value: string | string[]) => setCustomAnswers((p) => ({ ...p, [id]: value }));

  const toggleChecklistOption = (id: string, option: string) => {
    setCustomAnswers((p) => {
      const current = Array.isArray(p[id]) ? (p[id] as string[]) : [];
      const next = current.includes(option) ? current.filter((o) => o !== option) : [...current, option];
      return { ...p, [id]: next };
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch(`/api/v1/judge/submissions/${submission.id}/score`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ criteriaScores, recommendation, customAnswers, feedback }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveError(json.error?.message ?? t.form.saveErrorFallback);
        return;
      }
      onSaved(json.data);
    } catch {
      setSaveError("Couldn't reach the server to save your score. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const changeSelectionStatus = async (value: string) => {
    setStatusSaving("selection");
    setStatusError(null);
    const previous = selectionStatus;
    setSelectionStatus(value);
    try {
      const res = await fetch(`/api/v1/judge/submissions/${submission.id}/selection-status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selectionStatus: value }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSelectionStatus(previous);
        setStatusError(json.error?.message ?? "Failed to update selection status.");
        return;
      }
      onSaved({ selectionStatus: value });
    } catch {
      setSelectionStatus(previous);
      setStatusError("Couldn't reach the server to update selection status.");
    } finally {
      setStatusSaving(null);
    }
  };

  const changeSubmissionStatus = async (value: string) => {
    setStatusSaving("submission");
    setStatusError(null);
    const previous = submissionStatus;
    setSubmissionStatus(value);
    try {
      const res = await fetch(`/api/v1/judge/submissions/${submission.id}/submission-status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionStatus: value }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubmissionStatus(previous);
        setStatusError(json.error?.message ?? "Failed to update submission status.");
        return;
      }
      onSaved({ submissionStatus: value });
    } catch {
      setSubmissionStatus(previous);
      setStatusError("Couldn't reach the server to update submission status.");
    } finally {
      setStatusSaving(null);
    }
  };

  return (
    <div className="space-y-6">
      <button onClick={onBack} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-700 dark:hover:text-white transition-all">
        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
        {t.form.back}
      </button>

      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">{submission.projectTitle}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{submission.category}{submission.runtime ? ` · ${submission.runtime}` : ""}</p>
      </div>

      {!submission.canViewProject && (
        <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl px-4 py-3">
          <p className="text-xs font-bold text-amber-700 dark:text-amber-400">Your judge role doesn&apos;t include project viewing access — you can still score based on the title and category above.</p>
        </div>
      )}

      {submission.synopsis && (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">{t.form.synopsis}</p>
          <p className="text-sm text-slate-700 dark:text-slate-300">{submission.synopsis}</p>
        </div>
      )}

      {submission.mainProjectUrl && isSafeExternalUrl(submission.mainProjectUrl) && (
        <a
          href={submission.mainProjectUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-accent hover:bg-primary/8 transition-all"
        >
          {submission.downloadAllowed ? t.form.viewMedia : `${t.form.viewMedia} (streaming only)`}
        </a>
      )}

      {locked && (
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2">
          This submission was withdrawn — it&rsquo;s now locked and can no longer be scored or re-statused.
        </p>
      )}

      {(submission.canChangeSelectionStatus || submission.canChangeSubmissionStatus) && (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Status</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {submission.canChangeSubmissionStatus && (
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Submission Status</label>
                <select
                  value={submissionStatus}
                  disabled={locked || statusSaving === "submission"}
                  onChange={(e) => changeSubmissionStatus(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  {SUBMISSION_STATUSES.filter((s) => s !== "Withdrawn").map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            )}
            {submission.canChangeSelectionStatus && (
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Selection Status</label>
                <select
                  value={selectionStatus}
                  disabled={locked || statusSaving === "selection"}
                  onChange={(e) => changeSelectionStatus(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  {SELECTION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            )}
          </div>
          {statusError && <p className="text-xs font-bold text-red-500">{statusError}</p>}
        </div>
      )}

      {loadingForm ? (
        <p className="text-sm text-slate-400">{t.loading}</p>
      ) : formError ? (
        <div role="alert" className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/40 rounded-2xl p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-red-700 dark:text-red-300">{formError}</p>
          <button type="button" onClick={() => loadForm(submission.id)} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">Retry</button>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-primary/30 rounded-2xl p-6 space-y-5">
          <h2 className="font-bold text-slate-800 dark:text-white">{t.form.yourScore}</h2>

          {(judgingForm?.criteria ?? []).length === 0 ? (
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">{t.form.scoreLabel}</label>
              <input
                type="number"
                min={1}
                max={10}
                value={criteriaScores["Overall"] ?? 5}
                disabled={locked}
                onChange={(e) => setCriteriaScores((p) => ({ ...p, Overall: Number(e.target.value) }))}
                className="mt-1 w-32 px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-60"
              />
            </div>
          ) : (
            <div className="space-y-3">
              {judgingForm!.criteria.map((c) => (
                <div key={c} className="flex items-center justify-between gap-3">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300 flex-1">{c}</label>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={criteriaScores[c] ?? 5}
                      disabled={locked}
                      onChange={(e) => setCriteriaScores((p) => ({ ...p, [c]: Number(e.target.value) }))}
                      className="w-28 accent-primary disabled:opacity-60"
                    />
                    <span className="w-10 text-right text-xs font-black text-accent">{criteriaScores[c] ?? 5}/10</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {judgingForm?.showRecommendation && (
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Recommendation</p>
              <div className="flex flex-wrap gap-2">
                {RECOMMENDATION_OPTIONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    disabled={locked}
                    onClick={() => setRecommendation(r)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all disabled:opacity-60 disabled:cursor-not-allowed ${recommendation === r ? "bg-primary border-primary text-white" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/40"}`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          )}

          {(judgingForm?.customQuestions ?? []).map((q) => (
            <div key={q.id}>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                {q.question}{q.required && <span className="text-red-500 ml-1">*</span>}
              </label>
              {(q.type === "text") && (
                <input
                  type="text"
                  value={(customAnswers[q.id] as string) ?? ""}
                  onChange={(e) => setCustomAnswer(q.id, e.target.value)}
                  className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              )}
              {(q.type === "paragraph") && (
                <textarea
                  value={(customAnswers[q.id] as string) ?? ""}
                  onChange={(e) => setCustomAnswer(q.id, e.target.value)}
                  rows={3}
                  className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              )}
              {(q.type === "dropdown") && (
                <select
                  value={(customAnswers[q.id] as string) ?? ""}
                  onChange={(e) => setCustomAnswer(q.id, e.target.value)}
                  className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option value="">Select an option</option>
                  {(q.options ?? []).map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              )}
              {(q.type === "checkbox") && (
                <div className="mt-1.5 space-y-1.5">
                  {(q.options ?? []).map((opt) => {
                    const checked = Array.isArray(customAnswers[q.id]) && (customAnswers[q.id] as string[]).includes(opt);
                    return (
                      <label key={opt} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                        <input type="checkbox" checked={checked} onChange={() => toggleChecklistOption(q.id, opt)} className="accent-primary" />
                        {opt}
                      </label>
                    );
                  })}
                </div>
              )}
              {(q.type === "yesno") && (
                <div className="mt-1.5 flex gap-2">
                  {["Yes", "No"].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setCustomAnswer(q.id, opt)}
                      className={`flex-1 py-1.5 rounded-lg border text-xs font-bold transition-all ${customAnswers[q.id] === opt ? "bg-primary border-primary text-white" : "border-slate-200 dark:border-slate-700 text-slate-500"}`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {judgingForm?.showComments && submission.canAddNotes && (
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">{t.form.feedbackLabel}</label>
              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                rows={5}
                disabled={locked}
                placeholder={t.form.feedbackPlaceholder}
                className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-60"
              />
            </div>
          )}

          {saveError && <p className="text-xs font-bold text-red-500">{saveError}</p>}
          <div className="flex justify-end">
            <button onClick={handleSave} disabled={saving || locked} className="px-4 py-2.5 rounded-lg bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-all disabled:opacity-60">
              {saving ? t.form.saving : submission.scoredAt ? t.form.updateScore : t.form.submitScore}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
