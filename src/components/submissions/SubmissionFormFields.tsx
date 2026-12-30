"use client";

import type { SubmissionCustomQuestion, SubmissionFormAnswers } from "@/lib/submission-form-config";

// The creator-facing fill-in form, rendered as the "form" step of
// SubmitToFestivalModal. Same interaction patterns as the ticket checkout's
// DynamicFormFields (src/components/tickets/DynamicFormFields.tsx), kept as
// its own component since this form has no standard-field toggles or
// collect-from setting — just the organizer's own custom questions.
export default function SubmissionFormFields({
  questions,
  values,
  onChange,
  enforceRequired,
}: {
  questions: SubmissionCustomQuestion[];
  values: SubmissionFormAnswers;
  onChange: (values: SubmissionFormAnswers) => void;
  enforceRequired: boolean;
}) {
  const set = (id: string, val: string) => onChange({ ...values, [id]: val });

  const label = "block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5";
  const input = "w-full px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-200 text-sm";

  return (
    <div className="space-y-4">
      {questions.map((q) => (
        <div key={q.id}>
          <label className={label}>
            {q.label || "Untitled question"}
            {q.required && enforceRequired && <span className="ml-1 text-red-500">*</span>}
          </label>

          {q.type === "text" && (
            <input type="text" value={values[q.id] ?? ""} onChange={(e) => set(q.id, e.target.value)} className={input} />
          )}

          {q.type === "paragraph" && (
            <textarea rows={3} value={values[q.id] ?? ""} onChange={(e) => set(q.id, e.target.value)} className={`${input} resize-y`} />
          )}

          {q.type === "yes_no" && (
            <div className="flex gap-2">
              {["Yes", "No"].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => set(q.id, opt)}
                  className={`flex-1 px-3 py-2 rounded-lg border text-sm font-semibold transition-all ${values[q.id] === opt
                    ? "border-primary bg-primary/10 text-primary dark:border-primary dark:bg-primary/10 dark:text-[#38bdf8]"
                    : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                    }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}

          {q.type === "dropdown" && (
            <select value={values[q.id] ?? ""} onChange={(e) => set(q.id, e.target.value)} className={input}>
              <option value="">Select…</option>
              {q.options.filter(Boolean).map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          )}

          {q.type === "checkbox" && (
            <div className="space-y-1.5">
              {q.options.filter(Boolean).map((opt) => {
                const selected = (values[q.id] ?? "").split("||").filter(Boolean);
                const checked = selected.includes(opt);
                return (
                  <label key={opt} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        const next = checked ? selected.filter((o) => o !== opt) : [...selected, opt];
                        set(q.id, next.join("||"));
                      }}
                      className="w-4 h-4 accent-primary dark:accent-primary rounded"
                    />
                    {opt}
                  </label>
                );
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
