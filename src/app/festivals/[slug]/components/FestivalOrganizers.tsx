"use client";

import type { Festival } from "@/lib/data";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalDetail";

/* ── Icons ── */
function IconUsers() {
  return (
    <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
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

export default function FestivalOrganizers({ fest }: { fest: Festival }) {
  const t = usePageDict(pageDictionaries);
  const organizers = fest.organizers ?? [];

  if (organizers.length === 0) return null;

  return (
    <div>
      <SectionTitle>
        <IconUsers /> <span>{t.organizers.title}</span>
      </SectionTitle>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">
        {t.organizers.subtitle}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
        {organizers.map((org, index) => {
          const initials = org.name
            .split(" ")
            .map((n) => n[0])
            .join("")
            .substring(0, 2)
            .toUpperCase();

          return (
            <div
              key={index}
              className="glass rounded-lg p-5 flex items-center gap-4 hover:shadow-lg transition-all duration-300 cursor-default border border-slate-100/50 dark:border-slate-800/50"
            >
              {org.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={org.image}
                  alt={org.name}
                  className="w-14 h-14 rounded-full object-cover border-2 border-slate-100 dark:border-slate-800 shrink-0 shadow-sm"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-sm font-bold shrink-0 shadow-sm">
                  {initials}
                </div>
              )}
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">
                  {org.name}
                </h4>
                <p className="text-xs text-slate-550 dark:text-slate-400 truncate mt-0.5 font-medium">
                  {org.designation}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
