"use client";

// Generic repeatable-row editor shared by every admin "edit this entity's
// list data" section (Project credits/specs/awards/accreditations/news/
// attachments/socialLinks/gallery, Creator socialLinks/education/news/
// attachments/gallery) — one small component instead of a bespoke editor
// per list shape, parameterized by which text fields each row has.
export type ListFieldDef = { key: string; label: string; placeholder?: string; wide?: boolean };

export default function AdminListEditor<T extends Record<string, string>>({
  items,
  fields,
  onChange,
  addLabel,
  emptyRow,
}: {
  items: T[];
  fields: ListFieldDef[];
  onChange: (items: T[]) => void;
  addLabel: string;
  emptyRow: T;
}) {
  const update = (i: number, key: string, value: string) => {
    onChange(items.map((row, idx) => (idx === i ? { ...row, [key]: value } : row)));
  };
  const remove = (i: number) => onChange(items.filter((_, idx) => idx !== i));
  const add = () => onChange([...items, { ...emptyRow }]);

  return (
    <div className="space-y-2">
      {items.map((row, i) => (
        <div key={i} className="flex items-start gap-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 flex-1">
            {fields.map((f) => (
              <input
                key={f.key}
                type="text"
                value={row[f.key] ?? ""}
                onChange={(e) => update(i, f.key, e.target.value)}
                placeholder={f.placeholder ?? f.label}
                className={`w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 ${f.wide ? "sm:col-span-2 lg:col-span-3" : ""}`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => remove(i)}
            title="Remove"
            className="p-1.5 text-slate-400 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded-lg shrink-0 mt-0.5 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
      ))}
      <button type="button" onClick={add} className="text-[11px] font-bold text-accent hover:underline">
        + {addLabel}
      </button>
    </div>
  );
}
