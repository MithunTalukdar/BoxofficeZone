"use client";

import { isFieldVisible, type TicketFormConfig, type CustomAnswers } from "@/lib/ticket-form-config";

type Variant = "checkout" | "admin";

const STYLES: Record<Variant, { label: string; input: string; accent: string }> = {
  checkout: {
    label: "block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5",
    input: "w-full px-4 py-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-200 text-sm",
    accent: "text-red-500",
  },
  admin: {
    label: "block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wide",
    input: "w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary",
    accent: "text-[#e22635]",
  },
};

export default function DynamicFormFields({
  config,
  values,
  onChange,
  enforceRequired,
  variant,
}: {
  config: TicketFormConfig;
  values: CustomAnswers;
  onChange: (values: CustomAnswers) => void;
  enforceRequired: boolean;
  variant: Variant;
}) {
  const s = STYLES[variant];
  const custom = values.custom ?? {};

  const setCustom = (id: string, val: string) => {
    onChange({ ...values, custom: { ...custom, [id]: val } });
  };

  return (
    <div className="space-y-4">
      {isFieldVisible(config.enabledFields.address) && (
        <div>
          <label className={s.label}>
            Address
            {config.enabledFields.address === "required" && enforceRequired && <span className={`ml-1 ${s.accent}`}>*</span>}
          </label>
          <input
            type="text"
            value={values.address ?? ""}
            onChange={(e) => onChange({ ...values, address: e.target.value })}
            placeholder="Street, city, postal code"
            className={s.input}
          />
        </div>
      )}

      {isFieldVisible(config.enabledFields.gender) && (
        <div>
          <label className={s.label}>
            Gender
            {config.enabledFields.gender === "required" && enforceRequired && <span className={`ml-1 ${s.accent}`}>*</span>}
          </label>
          <input
            type="text"
            value={values.gender ?? ""}
            onChange={(e) => onChange({ ...values, gender: e.target.value })}
            placeholder="e.g. Female, Male, Non-binary"
            className={s.input}
          />
        </div>
      )}

      {isFieldVisible(config.enabledFields.dateOfBirth) && (
        <div>
          <label className={s.label}>
            Date of Birth
            {config.enabledFields.dateOfBirth === "required" && enforceRequired && <span className={`ml-1 ${s.accent}`}>*</span>}
          </label>
          <input
            type="date"
            value={values.dateOfBirth ?? ""}
            onChange={(e) => onChange({ ...values, dateOfBirth: e.target.value })}
            className={s.input}
          />
        </div>
      )}

      {config.customQuestions.map((q) => (
        <div key={q.id}>
          <label className={s.label}>
            {q.label || "Untitled question"}
            {q.required && enforceRequired && <span className={`ml-1 ${s.accent}`}>*</span>}
          </label>

          {q.type === "text" && (
            <input type="text" value={custom[q.id] ?? ""} onChange={(e) => setCustom(q.id, e.target.value)} className={s.input} />
          )}

          {q.type === "paragraph" && (
            <textarea rows={3} value={custom[q.id] ?? ""} onChange={(e) => setCustom(q.id, e.target.value)} className={`${s.input} resize-y`} />
          )}

          {q.type === "yes_no" && (
            <div className="flex gap-2">
              {["Yes", "No"].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setCustom(q.id, opt)}
                  className={`flex-1 px-3 py-2 rounded-lg border text-sm font-semibold transition-all ${custom[q.id] === opt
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
            <select value={custom[q.id] ?? ""} onChange={(e) => setCustom(q.id, e.target.value)} className={s.input}>
              <option value="">Select…</option>
              {q.options.filter(Boolean).map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          )}

          {q.type === "checkbox" && (
            <div className="space-y-1.5">
              {q.options.filter(Boolean).map((opt) => {
                const selected = (custom[q.id] ?? "").split("||").filter(Boolean);
                const checked = selected.includes(opt);
                return (
                  <label key={opt} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        const next = checked ? selected.filter((o) => o !== opt) : [...selected, opt];
                        setCustom(q.id, next.join("||"));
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
