import type { Festival, StatusUpdate } from "@/lib/data";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalDetail";

/* ── Icons ── */
function IconRadio() {
  return (
    <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="2" />
      <path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14" />
    </svg>
  );
}
function IconCheckCircle() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}
function IconInfo() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  );
}
function IconWarning() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-sans tracking-tight text-2xl md:text-2xl text-slate-900 dark:text-white mb-8 flex items-center gap-2.5">
      {children}
    </h2>
  );
}

const typeConfig: Record<
  NonNullable<StatusUpdate["type"]>,
  { dot: string; bg: string; text: string; icon: React.ReactNode }
> = {
  success: {
    dot: "bg-emerald-500",
    bg: "bg-emerald-500/8 dark:bg-emerald-500/10 border-emerald-500/20",
    text: "text-emerald-700 dark:text-emerald-400",
    icon: <IconCheckCircle />,
  },
  info: {
    dot: "bg-blue-500",
    bg: "bg-blue-500/8 dark:bg-blue-500/10 border-blue-500/20",
    text: "text-blue-700 dark:text-blue-400",
    icon: <IconInfo />,
  },
  warning: {
    dot: "bg-amber-500",
    bg: "bg-amber-500/8 dark:bg-amber-500/10 border-amber-500/20",
    text: "text-amber-700 dark:text-amber-400",
    icon: <IconWarning />,
  },
};

export default function FestivalStatus({ fest }: { fest: Festival }) {
  const t = usePageDict(pageDictionaries).status;
  const updates = fest.statusUpdates ?? [];
  if (updates.length === 0) return null;

  return (
    <div>
      <SectionTitle>
        <IconRadio /> <span>{t.title}</span>
      </SectionTitle>

      <div className="relative pl-8">
        {/* Vertical line */}
        <div className="absolute left-3 top-3 bottom-3 w-px bg-gradient-to-b from-emerald-400/50 via-blue-400/30 to-amber-400/20" />

        <div className="space-y-5">
          {updates.map((update, i) => {
            const cfg = typeConfig[update.type ?? "info"];
            return (
              <div key={i} className="relative">
                {/* Dot */}
                <div
                  className={`absolute -left-5 top-3 w-3 h-3 rounded-full ring-2 ring-white dark:ring-slate-950 ${cfg.dot}`}
                />

                <div className={`rounded-lg px-5 py-4 border ${cfg.bg}`}>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-1">
                    <div className="flex items-center gap-2">
                      <span className={cfg.text}>{cfg.icon}</span>
                      <span className={`text-xs font-bold uppercase tracking-wider ${cfg.text}`}>
                        {t.types[update.type ?? "info"]}
                      </span>
                    </div>
                    <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">
                      {update.date}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {update.text}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
