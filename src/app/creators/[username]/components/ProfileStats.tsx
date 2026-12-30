"use client";

import { creator } from "@/lib/creators";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/creators";

interface ProfileStatsProps {
  creator: creator;
}

interface StatItem {
  value: string | number;
  label: string;
  sublabel?: string;
  accent: string; // tailwind colour token applied as text color
  icon: React.ReactNode;
}

const StatCard = ({ stat }: { stat: StatItem }) => (
  <div className="relative flex flex-col justify-between p-5 rounded-lg bg-white/40 dark:bg-slate-900/20 border border-slate-200/50 dark:border-slate-800/40 backdrop-blur-md overflow-hidden group transition-all duration-300 hover:shadow-xl hover:shadow-primary/5">
    {/* Subtle radial glow */}
    <div className={`absolute -top-8 -right-8 w-28 h-28 rounded-full opacity-10 group-hover:opacity-20 blur-2xl transition-opacity duration-300 ${stat.accent.replace("text-", "bg-")}`} />

    {/* Icon */}
    <div className={`w-11 h-11 rounded-lg flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110 ${stat.accent.replace("text-", "bg-")}/10`}>
      <span className={`${stat.accent}`}>{stat.icon}</span>
    </div>

    {/* Value */}
    <div>
      <p className={`text-3xl font-black font-serif ${stat.accent} leading-none tracking-tight`}>
        {stat.value}
      </p>
      <p className="mt-2 text-xs font-bold text-slate-900 dark:text-slate-100">
        {stat.label}
      </p>
      {stat.sublabel && (
        <p className="mt-0.5 text-[10px] text-slate-400 dark:text-slate-500">{stat.sublabel}</p>
      )}
    </div>
  </div>
);

export default function ProfileStats({ creator }: ProfileStatsProps) {
  const t = usePageDict(pageDictionaries);
  const stats: StatItem[] = [
    {
      value: creator.totalAwards,
      label: t.stats.awardsWon,
      sublabel: t.stats.awardsWonSub,
      accent: "text-amber-500",
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
        </svg>
      ),
    },
    {
      value: creator.totalOfficialSelections,
      label: t.stats.festivalSelections,
      sublabel: t.stats.festivalSelectionsSub,
      accent: "text-emerald-500",
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
      ),
    },
  ];

  // Nothing to show yet for this creator — a "0 Awards Won / 0 Festival
  // Selections" row reads as a discouraging, empty-looking block rather than
  // useful info, so skip it entirely until there's a real number to show.
  if (creator.totalAwards === 0 && creator.totalOfficialSelections === 0) return null;

  return (
    <div className="grid grid-cols-2 gap-4">
      {stats.map((stat) => (
        <StatCard key={stat.label} stat={stat} />
      ))}
    </div>
  );
}
