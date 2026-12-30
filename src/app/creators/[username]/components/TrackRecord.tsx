"use client";

import { useMemo } from "react";
import { creator } from "@/lib/creators";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/creators";
import type { Dict } from "@/lib/i18n/pages/creators/en";

function IconRibbon() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="12" cy="8" r="7" />
      <path d="M8.21 13.89L7 23l5-3 5 3-1.21-9.12" />
    </svg>
  );
}

interface TrackRecordProps {
  creator: creator;
}

function getAwardTypeMeta(t: Dict) {
  return {
    won: {
      label: t.trackRecord.awardWon,
      icon: (
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
        </svg>
      ),
      badgeClass:
        "bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-700/40",
    },
    nominated: {
      label: t.trackRecord.nominated,
      icon: (
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      badgeClass:
        "bg-violet-50 dark:bg-violet-900/20 text-violet-700 dark:text-violet-400 border border-violet-200 dark:border-violet-700/40",
    },
    "official-selection": {
      label: t.trackRecord.officialSelection,
      icon: (
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      ),
      badgeClass:
        "bg-primary/8 dark:bg-primary/15 text-primary border border-primary/20",
    },
  };
}

function getYearColor(year: string, index: number) {
  const YEAR_COLORS = [
    {
      badge: "bg-blue-500/10 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/15",
      dot: "bg-blue-500 dark:bg-blue-600",
      shadow: "shadow-blue-500/20"
    },
    {
      badge: "bg-purple-500/10 dark:bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/15",
      dot: "bg-purple-500 dark:bg-purple-600",
      shadow: "shadow-purple-500/20"
    },
    {
      badge: "bg-amber-500/10 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/15",
      dot: "bg-amber-500 dark:bg-amber-600",
      shadow: "shadow-amber-500/20"
    },
    {
      badge: "bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/15",
      dot: "bg-emerald-500 dark:bg-emerald-600",
      shadow: "shadow-emerald-500/20"
    }
  ];
  return YEAR_COLORS[index % YEAR_COLORS.length];
}

export default function TrackRecord({ creator }: TrackRecordProps) {
  const t = usePageDict(pageDictionaries);
  const awardTypeMeta = useMemo(() => getAwardTypeMeta(t), [t]);
  // Collect all awards from all projects and group them chronologically
  const groupedAwards = useMemo(() => {
    const allAwards = creator.projects.flatMap((project) =>
      (project.awards ?? []).map((award) => ({
        ...award,
        projectTitle: project.title,
      }))
    );

    // Sort chronologically (oldest to newest, top to bottom)
    const sorted = [...allAwards].sort((a, b) => parseInt(a.year) - parseInt(b.year));

    // Group by year
    const groups: Record<string, typeof allAwards> = {};
    sorted.forEach((award) => {
      if (!groups[award.year]) {
        groups[award.year] = [];
      }
      groups[award.year].push(award);
    });

    return groups;
  }, [creator.projects]);

  const sortedYears = useMemo(() => {
    return Object.keys(groupedAwards).sort((a, b) => parseInt(a) - parseInt(b));
  }, [groupedAwards]);

  if (sortedYears.length === 0) return null;

  return (
    <div className="glass rounded-lg p-5">
      {/* Header */}
      <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
        <IconRibbon />
        <span>{t.trackRecord.title}</span>
      </h3>

      {/* Timeline view */}
      <div className="relative pl-10">
        {/* Vertical timeline line */}
        <div className="absolute left-[18px] top-6 bottom-6 w-px bg-slate-200 dark:bg-slate-800/50" />

        <div className="space-y-6">
          {sortedYears.map((year, idx) => {
            const yearAwards = groupedAwards[year];
            const colorMeta = getYearColor(year, idx);
            return (
              <div key={year} className="relative group">
                {/* Timeline checkmark circle indicator */}
                <div className={`absolute -left-10 top-5 w-5 h-5 rounded-full ${colorMeta.dot} flex items-center justify-center shadow-md ${colorMeta.shadow} ring-4 ring-white dark:ring-slate-950 transition-all duration-300 group-hover:scale-110`}>
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>

                {/* Year Card */}
                <div className="glass backdrop-blur-md bg-white/35 dark:bg-slate-900/10 border border-slate-200/40 dark:border-slate-800/35 rounded-lg p-5 transition-all duration-300 hover:shadow-xl hover:shadow-primary/5 hover:border-slate-300 dark:hover:border-slate-700">
                  <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-200/20 dark:border-slate-800/20">
                    {/* Colourful Year Pill */}
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold leading-none tracking-wide ${colorMeta.badge}`}>
                      {year}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/25 dark:border-slate-700/25">
                      {yearAwards.length} {yearAwards.length === 1 ? t.trackRecord.recognition : t.trackRecord.recognitions}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {yearAwards.map((award, aIdx) => {
                      const meta = awardTypeMeta[award.type];
                      return (
                        <div
                          key={aIdx}
                          className="flex items-start gap-3 p-3 rounded-lg bg-white/20 dark:bg-slate-900/10 border border-slate-200/25 dark:border-slate-800/25 transition-all duration-300 hover:bg-white/40 dark:hover:bg-slate-900/30"
                        >
                          {/* Recognition Type Icon */}
                          <div className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center ${meta.badgeClass} shadow-sm`}>
                            {meta.icon}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                              <span className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                                {award.festival}
                              </span>
                              <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider ${meta.badgeClass}`}>
                                {meta.label}
                              </span>
                            </div>
                            <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-1.5 leading-relaxed">
                              <span>{award.category}</span>
                              <span className="text-slate-300 dark:text-slate-700">•</span>
                              <span className="italic font-semibold text-slate-600 dark:text-slate-300 leading-tight">{award.projectTitle}</span>
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
