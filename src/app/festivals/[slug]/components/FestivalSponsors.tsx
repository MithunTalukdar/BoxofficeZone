"use client";

import type { Festival } from "@/lib/data";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalDetail";

/* ── Icons ── */
function IconSponsor() {
  return (
    <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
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

export default function FestivalSponsors({ fest }: { fest: Festival }) {
  const t = usePageDict(pageDictionaries).sponsors;
  const sponsors = fest.sponsors ?? [];

  if (sponsors.length === 0) return null;

  return (
    <div>
      <SectionTitle>
        <IconSponsor /> <span>{t.title}</span>
      </SectionTitle>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">
        {t.subtitle}
      </p>

      <div className="flex flex-wrap items-start gap-x-10 gap-y-8">
        {sponsors.map((sponsor, index) => (
          <div key={index} className="flex flex-col items-center gap-2.5 w-28">
            <img
              src={sponsor.logo}
              alt={sponsor.title ?? t.sponsorFallback}
              className="h-14 w-auto max-w-[9rem] object-contain"
            />
            {sponsor.title && (
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300 text-center truncate w-full">
                {sponsor.title}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
