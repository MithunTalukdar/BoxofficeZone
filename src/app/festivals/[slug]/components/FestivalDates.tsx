"use client";

import { useEffect, useState } from "react";
import { type Festival, parseDate, getMiddleDate } from "@/lib/data";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalDetail";
import { daysBetween } from "@/lib/date-days-until";

/* ── Icons ── */
function IconCalendarOpen() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
      <path d="M8 14h.01M12 14h.01M16 14h.01" />
    </svg>
  );
}
function IconCalendarHeader() {
  return (
    <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
      <path d="M8 14h.01M12 14h.01M16 14h.01" />
    </svg>
  );
}
function IconPencil() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}
function IconClock() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}
function IconBell() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}
function IconFilm() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18" />
      <line x1="7" y1="2" x2="7" y2="22" />
      <line x1="17" y1="2" x2="17" y2="22" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <line x1="2" y1="7" x2="7" y2="7" />
      <line x1="2" y1="17" x2="7" y2="17" />
      <line x1="17" y1="17" x2="22" y2="17" />
      <line x1="17" y1="7" x2="22" y2="7" />
    </svg>
  );
}
function IconTrophy() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  );
}
function IconGlobe() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}
function IconAlertCircle() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

function IconTag() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82zM7 7h.01" />
    </svg>
  );
}

type Step = {
  key: string;
  label: string;
  sublabel: string;
  date: string | undefined;
  icon: React.ReactNode;
  accentClass: string;
  dotBg: string;
  barColor: string;
};



function diffDays(a: Date, b: Date) {
  return daysBetween(a, b);
}

function progressBetween(start: Date | null, end: Date | null, now: Date): number {
  if (!start || !end) return 0;
  const total = end.getTime() - start.getTime();
  if (total <= 0) return 0;
  const elapsed = now.getTime() - start.getTime();
  return Math.min(100, Math.max(0, (elapsed / total) * 100));
}

export default function FestivalDates({ fest }: { fest: Festival }) {
  const t = usePageDict(pageDictionaries);
  const [now, setNow] = useState(new Date("2025-01-01T00:00:00Z")); // Static placeholder for SSR

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(new Date());
    const interval = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(interval);
  }, []);

  // Festival-level deadlines the organizer configured in Dates & Deadlines.
  // Fall back to whatever's linked to the first category for older festivals
  // that predate the top-level list.
  const festDeadlines: { label: string; date: string }[] =
    fest.deadlines?.length
      ? fest.deadlines
      : (fest.categories?.[0]?.deadlines ?? []).map(d => ({ label: d.label, date: d.date }));
  const findDeadline = (kw: string) => festDeadlines.find(d => (d.label ?? "").toLowerCase().includes(kw));
  const earlyBirdDeadline = findDeadline("early");
  const regularDeadline = findDeadline("regular");
  const lateDeadline = findDeadline("late");
  const finalDeadline = findDeadline("final");

  const openDateStr = fest.openDate;
  // When the organizer has configured explicit deadlines, show exactly those —
  // no fabricated middle-dates. Only fall back to derived values for festivals
  // with no configured deadlines at all.
  const hasConfigured = (fest.deadlines?.length ?? 0) > 0;
  const regularDateStr = regularDeadline?.date || (hasConfigured ? undefined : (fest.submissionDate ?? fest.deadline));
  const finalDateStr = finalDeadline?.date || (hasConfigured ? undefined : fest.nextDeadline);
  const earlyDateStr = earlyBirdDeadline?.date || (hasConfigured ? undefined : (openDateStr && regularDateStr ? getMiddleDate(openDateStr, regularDateStr) : undefined));
  const lateDateStr = lateDeadline?.date || (hasConfigured ? undefined : (regularDateStr && finalDateStr ? getMiddleDate(regularDateStr, finalDateStr) : undefined));

  // Any configured deadline that isn't one of the four standard rounds still
  // gets its own step on the timeline (e.g. "Extended Deadline").
  const namedRounds = new Set([earlyBirdDeadline, regularDeadline, lateDeadline, finalDeadline].filter(Boolean));
  const extraDeadlines = festDeadlines.filter(d => d.date && !namedRounds.has(d));

  const steps: Step[] = [
    {
      key: "open",
      label: t.dates.steps.open.label,
      sublabel: t.dates.steps.open.sublabel,
      date: openDateStr,
      icon: <IconCalendarOpen />,
      accentClass: "text-emerald-600 dark:text-emerald-400",
      dotBg: "bg-emerald-500",
      barColor: "bg-emerald-500",
    },
    {
      key: "early",
      label: t.dates.steps.early.label,
      sublabel: t.dates.steps.early.sublabel,
      date: earlyDateStr,
      icon: <IconClock />,
      accentClass: "text-teal-600 dark:text-teal-400",
      dotBg: "bg-teal-500",
      barColor: "bg-teal-500",
    },
    {
      key: "regular",
      label: t.dates.steps.regular.label,
      sublabel: t.dates.steps.regular.sublabel,
      date: regularDateStr,
      icon: <IconClock />,
      accentClass: "text-blue-600 dark:text-blue-400",
      dotBg: "bg-blue-500",
      barColor: "bg-blue-500",
    },
    {
      key: "late",
      label: t.dates.steps.late.label,
      sublabel: t.dates.steps.late.sublabel,
      date: lateDateStr,
      icon: <IconClock />,
      accentClass: "text-amber-600 dark:text-amber-400",
      dotBg: "bg-amber-500",
      barColor: "bg-amber-500",
    },
    {
      key: "final",
      label: t.dates.steps.final.label,
      sublabel: t.dates.steps.final.sublabel,
      date: finalDateStr,
      icon: <IconClock />,
      accentClass: "text-red dark:text-red",
      dotBg: "bg-red",
      barColor: "bg-red",
    },
    ...extraDeadlines.map((d, i) => ({
      key: `deadline-extra-${i}`,
      label: d.label || t.dates.steps.regular.label,
      sublabel: t.dates.steps.regular.sublabel,
      date: d.date,
      icon: <IconClock />,
      accentClass: "text-blue-600 dark:text-blue-400",
      dotBg: "bg-blue-500",
      barColor: "bg-blue-500",
    })),
    {
      key: "notification",
      label: t.dates.steps.notification.label,
      sublabel: t.dates.steps.notification.sublabel,
      date: fest.notificationDate,
      icon: <IconBell />,
      accentClass: "text-purple-600 dark:text-purple-400",
      dotBg: "bg-purple-500",
      barColor: "bg-purple-500",
    },
    {
      key: "event",
      label: t.dates.steps.event.label,
      sublabel: t.dates.steps.event.sublabel,
      date: fest.eventDate,
      icon: <IconFilm />,
      accentClass: "text-red dark:text-red",
      dotBg: "bg-red",
      barColor: "bg-red",
    },
    {
      key: "results",
      label: t.dates.steps.results.label,
      sublabel: t.dates.steps.results.sublabel,
      date: fest.publishDate,
      icon: <IconTrophy />,
      accentClass: "text-yellow-600 dark:text-yellow-400",
      dotBg: "bg-yellow-500",
      barColor: "bg-yellow-500",
    },
  ].filter((s) => s.date) as Step[];

  // Compute phase progress: from openDate → nextDeadline
  const phaseStart = parseDate(fest.openDate);
  const phaseEnd = parseDate(fest.nextDeadline);
  const overallPct = progressBetween(phaseStart, phaseEnd, now);
  const submissionsActive = phaseStart && phaseEnd
    ? now >= phaseStart && now <= phaseEnd
    : false;

  // Days until final deadline
  const finalDate = parseDate(fest.nextDeadline);
  const daysUntilFinal = finalDate ? diffDays(now, finalDate) : null;

  return (
    <div>
      <h2 className="font-sans tracking-tight text-2xl md:text-2xl text-slate-900 dark:text-white mb-2 flex items-center gap-2.5">
        <IconCalendarHeader /> <span>{t.dates.title}</span>
      </h2>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">
        {t.dates.subtitle}
      </p>

      {/* ── Overall progress bar ── */}
      {phaseStart && phaseEnd && (
        <div className="glass rounded-lg p-5 mb-8">
          <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <div className={`w-2.5 h-2.5 rounded-full ${submissionsActive ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
              <span className="text-sm font-bold text-slate-800 dark:text-white">
                {submissionsActive ? t.dates.submissionsOpen : overallPct >= 100 ? t.dates.submissionsClosed : t.dates.submissionsNotYetOpen}
              </span>
            </div>
            {daysUntilFinal !== null && daysUntilFinal >= 0 && (
              <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border ${daysUntilFinal <= 7
                ? "bg-red/10 text-red border-red/25"
                : daysUntilFinal <= 30
                  ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25"
                  : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
                }`}>
                <IconAlertCircle />
                {daysUntilFinal === 0
                  ? t.dates.deadlineToday
                  : daysUntilFinal === 1
                    ? t.dates.oneDayUntilFinal
                    : t.dates.daysUntilFinal.replace("{days}", String(daysUntilFinal))}
              </span>
            )}
            {daysUntilFinal !== null && daysUntilFinal < 0 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">
                {t.dates.deadlinePassed}
              </span>
            )}
          </div>

          {/* Progress bar */}
          <div className="relative h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-emerald-500 via-blue-500 to-amber-500 transition-all duration-1000"
              style={{ width: `${overallPct}%` }}
            />
          </div>

          {/* Phase labels */}
          <div className="flex justify-between mt-2 text-[10px] font-semibold text-slate-400 dark:text-slate-500">
            <span>{t.dates.open}</span>
            <span>{t.dates.throughSubmissionWindow.replace("{pct}", String(Math.round(overallPct)))}</span>
            <span>{t.dates.closed}</span>
          </div>
        </div>
      )
      }

      {/* ── Horizontal Milestone Progress Track (Image 4 Timeline) ── */}
      {steps.length > 0 && (() => {
        const pastSteps = steps.filter((s) => {
          const d = parseDate(s.date);
          return d ? now > d : false;
        }).length;
        const trackPct =
          steps.length <= 1
            ? pastSteps > 0
              ? 100
              : 0
            : pastSteps === 0
              ? 0
              : pastSteps >= steps.length
                ? 100
                : Math.min(100, Math.round(((pastSteps - 0.5) / (steps.length - 1)) * 100));
        return (
          <div className="glass rounded-2xl p-5 mb-6 border border-violet-400/20 overflow-x-auto no-scrollbar">
            <div
              className="flex items-start justify-between gap-4 relative"
              style={{ minWidth: `${Math.max(420, steps.length * 108)}px` }}
            >
              <div className="absolute left-6 right-6 top-4 h-0.5 bg-slate-200 dark:bg-white/10 overflow-hidden rounded-full">
                <div
                  className="h-full bg-linear-to-r from-violet-500 via-fuchsia-500 to-pink-500 shadow-[0_0_12px_rgba(168,85,247,0.65)] transition-all duration-700"
                  style={{ width: `${trackPct}%` }}
                />
              </div>
              {steps.map((step) => {
                const stepDate = parseDate(step.date);
                const isPast = stepDate ? now > stepDate : false;
                return (
                  <div key={`h-${step.key}`} className="relative z-10 flex flex-col items-center text-center flex-1 min-w-0 px-1">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center border-2 mb-2 transition-all ${
                        isPast
                          ? "bg-linear-to-br from-violet-600 to-fuchsia-500 border-violet-300/60 text-white shadow-[0_0_14px_rgba(124,58,237,0.5)]"
                          : "bg-white dark:bg-[#101428] border-slate-300 dark:border-white/25 text-slate-500 dark:text-slate-300"
                      }`}
                    >
                      {isPast ? (
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-violet-400" />
                      )}
                    </div>
                    <span className="text-[11px] font-bold text-slate-900 dark:text-white leading-tight line-clamp-1">
                      {step.label}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      {step.date}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* ── Timeline ── */}
      <div className="relative pl-10">
        {/* Vertical track */}
        <div className="absolute left-[18px] top-6 bottom-6 w-px bg-slate-200 dark:bg-slate-800" />

        <div className="space-y-5">
          {steps.map((step, idx) => {
            const stepDate = parseDate(step.date);
            const isPast = stepDate ? now > stepDate : false;
            const isCurrent = idx < steps.length - 1 && stepDate
              ? isPast && !parseDate(steps[idx + 1]?.date) || (isPast && parseDate(steps[idx + 1]?.date) ? now < parseDate(steps[idx + 1]!.date)! : false)
              : false;
            const daysAway = stepDate ? diffDays(now, stepDate) : null;

            return (
              <div key={step.key} className="relative group">
                {/* Dot on timeline */}
                <div
                  className={`absolute -left-10 top-5 w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all ${isPast
                    ? `${step.dotBg} border-transparent`
                    : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600"
                    }`}
                >
                  {isPast && (
                    <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </div>

                {/* Card */}
                <div className={`glass rounded-lg overflow-hidden transition-all duration-200 group-hover:shadow-md ${isPast ? "opacity-70" : "opacity-100"
                  }`}>
                  {/* Left accent bar */}
                  <div className="flex">
                    <div className={`w-1 shrink-0 ${step.dotBg}`} />
                    <div className="flex-1 p-4">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        {/* Left: icon + labels */}
                        <div className="flex items-start gap-3">
                          <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${isPast
                            ? "bg-slate-100 dark:bg-slate-800 text-slate-400"
                            : `bg-gradient-to-br from-slate-100 to-slate-50 dark:from-slate-800 dark:to-slate-700 ${step.accentClass}`
                            }`}>
                            {step.icon}
                          </div>
                          <div>
                            <p className={`text-sm font-bold leading-tight ${isPast
                              ? "text-slate-500 dark:text-slate-500 line-through decoration-1"
                              : "text-slate-900 dark:text-white"
                              }`}>
                              {step.label}
                            </p>
                            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                              {step.sublabel}
                            </p>
                          </div>
                        </div>

                        {/* Right: date + badge */}
                        <div className="flex flex-col items-start sm:items-end gap-1.5 pl-12 sm:pl-0">
                          <span className={`text-sm font-bold tabular-nums ${step.accentClass}`}>
                            {step.date}
                          </span>
                          {isPast && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500">
                              {t.dates.passed}
                            </span>
                          )}
                          {!isPast && daysAway !== null && daysAway >= 0 && (
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${daysAway === 0
                              ? "bg-red/10 text-red border-red/25"
                              : daysAway <= 7
                                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25"
                                : daysAway <= 30
                                  ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                              }`}>
                              {daysAway === 0 ? t.dates.today : t.dates.daysAway.replace("{days}", String(daysAway))}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Timezone note */}
      {/* {
        fest.timezone && (
          <div className="mt-6 flex items-center gap-2 text-xs text-slate-400 dark:text-slate-500">
            <IconGlobe />
            <span>
              All times in {fest.timezone}
              {fest.fromTime && fest.toTime && ` · Office hours ${fest.fromTime} – ${fest.toTime}`}
            </span>
          </div>
        )
      } */}
    </div >
  );
}
