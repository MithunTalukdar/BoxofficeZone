"use client";

import { creator } from "@/lib/creators";

function IconTrophy() {
  return (
    <svg className="w-5 h-5 text-amber-500 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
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
    <svg className="w-8 h-8 text-slate-400 dark:text-slate-500" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
      <path d="M7 3h10" />
      <path d="M12 21a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z" />
      <path d="M9.1 12.9 7 3" />
      <path d="M14.9 12.9 17 3" />
    </svg>
  );
}

function IconAwardCard() {
  return (
    <svg className="w-6 h-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
    </svg>
  );
}

function IconPin() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
    </svg>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-sans tracking-tight text-2xl md:text-2xl text-slate-900 dark:text-white mb-4 flex items-center gap-2.5">
      {children}
    </h2>
  );
}

export default function ProfileAwards({ creator }: { creator: creator }) {
  // Dynamically extract all awards from all projects of the creator
  const awards = creator.projects.reduce((acc, project) => {
    if (project.awards) {
      project.awards.forEach((award) => {
        acc.push({
          ...award,
          projectTitle: project.title,
        });
      });
    }
    return acc;
  }, [] as Array<{
    festival: string;
    category: string;
    year: string;
    type: "won" | "nominated" | "official-selection";
    country?: string;
    place?: string;
    date?: string;
    projectTitle: string;
  }>);

  const awardTypeConfig = {
    won: {
      label: "Winner",
      className: "bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/40",
    },
    nominated: {
      label: "Nominated",
      className: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30",
    },
    "official-selection": {
      label: "Official Selection",
      className: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
    },
  };

  if (awards.length === 0) {
    return (
      <div className="space-y-6">
        <SectionTitle>
          <IconTrophy /> <span>Awards & Prizes</span>
        </SectionTitle>
        <div className="glass backdrop-blur-sm bg-slate-50/50 dark:bg-slate-950/20 border border-slate-200/40 dark:border-slate-800/35 rounded-2xl p-8 text-center text-slate-400 dark:text-slate-500 flex flex-col items-center justify-center gap-3">
          <IconMedal />
          <p className="text-sm font-medium">No awards recorded yet.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <SectionTitle>
        <IconTrophy /> <span>Awards & Prizes</span>
      </SectionTitle>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {awards.map((award, i) => {
          const cfg = awardTypeConfig[award.type];
          return (
            <div
              key={i}
              className="glass rounded-lg p-4 flex items-start gap-3 hover:shadow-md transition-shadow"
            >
              <div className={`mt-0.5 shrink-0 rounded-full p-2.5 border ${cfg.className}`}>
                <IconAwardCard />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-800 dark:text-white">
                  {award.festival}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {award.category}
                </p>
                {(award.place || award.country) && (
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 flex items-center gap-1">
                    <IconPin />
                    {[award.place, award.country].filter(Boolean).join(", ")}
                  </p>
                )}
                <p className="text-[10px] text-slate-400 mt-1">
                  {award.date ?? award.year}
                </p>
                <span className={`inline-block mt-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full border ${cfg.className}`}>
                  {cfg.label}
                </span>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5 pt-1.5 border-t border-slate-200/30 dark:border-slate-800/30 truncate" title={award.projectTitle}>
                  {award.projectTitle}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
