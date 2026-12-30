import type { Festival } from "@/lib/data";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalDetail";

/* ── Icons ── */
function IconTrophy() {
  return (
    <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  );
}
function IconMedal() {
  return (
    <svg className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
      <path d="M7 3h10" />
      <path d="M12 21a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z" />
      <path d="M9.1 12.9 7 3" />
      <path d="M14.9 12.9 17 3" />
    </svg>
  );
}
function IconAwardCard() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
    </svg>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-sans tracking-tight text-2xl md:text-2xl text-slate-900 dark:text-white mb-2 flex items-center gap-2.5">
      {children}
    </h2>
  );
}

export default function FestivalAwards({ fest }: { fest: Festival }) {
  const t = usePageDict(pageDictionaries);
  const awards = fest.awards ?? [];

  if (awards.length === 0) {
    return (
      <div>
        <SectionTitle>
          <IconTrophy /> <span>{t.awards.title}</span>
        </SectionTitle>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">
          {fest.awardsDescription || t.awards.subtitle}
        </p>
        <div className="glass rounded-lg p-8 text-center text-slate-400 dark:text-slate-500 flex flex-col items-center justify-center gap-3">
          <IconMedal />
          <p className="text-sm">{t.awards.comingSoon}</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <SectionTitle>
        <IconTrophy /> <span>{t.awards.title}</span>
      </SectionTitle>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">
        {fest.awardsDescription || t.awards.subtitle}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {awards.map((award) => (
          <div
            key={award.title}
            className="glass rounded-2xl p-5 flex flex-col gap-3 border border-slate-200/70 dark:border-white/12 hover:border-violet-400/45 hover:shadow-lg hover:shadow-violet-500/10 transition-all duration-300 group"
          >
            {/* Icon */}
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 overflow-hidden group-hover:scale-110 transition-transform duration-300 ${
                  award.icon ? "" : "text-amber-500 bg-gradient-to-br from-amber-500/15 to-amber-600/5 border border-amber-500/20"
                }`}
              >
                {award.icon ? (
                  <img src={award.icon} alt="" className="w-full h-full object-cover" />
                ) : (
                  <IconAwardCard />
                )}
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug group-hover:text-red transition-colors">
                  {award.title}
                </h3>
              </div>
            </div>
            {/* Description */}
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {award.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
