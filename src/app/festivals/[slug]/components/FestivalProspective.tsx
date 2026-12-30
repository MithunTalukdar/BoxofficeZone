import type { Festival } from "@/lib/data";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalDetail";
import { getCurrencySymbol } from "@/lib/currency";

function IconChart() {
  return (
    <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path d="M3 3v18h18" />
      <path d="m19 9-5 5-4-4-3 3" />
    </svg>
  );
}

export default function FestivalProspective({ fest }: { fest: Festival }) {
  const t = usePageDict(pageDictionaries).prospective;
  const p = fest.prospective ?? {};

  const stats = [
    { value: p.attendance, label: t.attendance },
    { value: p.submissions, label: t.submissions },
    { value: p.projectsSelected, label: t.projectsSelected },
    { value: p.awardsPresented, label: t.awardsPresented },
    // Prize amount is shown in the event's own currency (no visitor conversion).
    { value: p.prizeAmount ? `${getCurrencySymbol(fest.currency)}${p.prizeAmount}` : undefined, label: "Prize Amount" },
    { value: p.venues, label: "Venues" },
  ].filter((s): s is { value: string; label: string } => !!s.value && s.value.trim().length > 0);

  if (stats.length === 0) return null;

  return (
    <div>
      <h2 className="font-sans tracking-tight text-2xl md:text-2xl text-slate-900 dark:text-white mb-2 flex items-center gap-2.5">
        <IconChart />
        <span>{t.title}</span>
      </h2>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">{t.subtitle}</p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-xl bg-slate-50/60 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800/80 px-4 py-4 text-center"
          >
            <span className="block text-xl md:text-2xl font-black text-slate-900 dark:text-white leading-none">
              {s.value}
            </span>
            <span className="block text-[10px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wide mt-1.5">
              {s.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
