"use client";

import { useState, useEffect } from "react";
import { type Festival, parseDate } from "@/lib/data";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalDetail";
import { useFeeConverter } from "@/lib/useFeeConverter";

/* ── Icons ── */
function IconTarget() {
  return (
    <svg className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  );
}

function IconChevronDown() {
  return (
    <svg className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-colors shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
    </svg>
  );
}

function IconChevronUp() {
  return (
    <svg className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-colors shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
    </svg>
  );
}

function IconSend() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
    </svg>
  );
}

function IconClipboard() {
  return (
    <svg className="w-8 h-8 text-slate-400 dark:text-slate-600" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
    </svg>
  );
}

function IconLock() {
  return (
    <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 11V7a4 4 0 018 0v4" />
    </svg>
  );
}

// Runtime requirement as a single readable line, e.g. "Under 20 min" /
// "Over 60 min" / "60–90 min". Returns null when unset.
function runtimeRequirementLabel(e?: { runtimeType?: string; runtimeValue?: string; runtimeMax?: string }): string | null {
  if (!e?.runtimeType || !e.runtimeValue) return null;
  if (e.runtimeType === "under") return `Under ${e.runtimeValue} min`;
  if (e.runtimeType === "over") return `Over ${e.runtimeValue} min`;
  if (e.runtimeType === "between" && e.runtimeMax) return `${e.runtimeValue}–${e.runtimeMax} min`;
  return null;
}



export default function FestivalCategories({ fest, onSubmitCategory }: { fest: Festival; onSubmitCategory?: (categoryKey: string) => void }) {
  const t = usePageDict(pageDictionaries);
  const convertFee = useFeeConverter(fest.currency);
  const categories = fest.categories ?? [];
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0); // first expanded by default
  const [now, setNow] = useState(new Date("2025-01-01T00:00:00Z")); // Static placeholder for SSR

  useEffect(() => {
    const t = setTimeout(() => {
      setNow(new Date());
    }, 0);
    const interval = setInterval(() => setNow(new Date()), 60000);
    return () => {
      clearTimeout(t);
      clearInterval(interval);
    };
  }, []);

  const toggleExpand = (index: number) => {
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  return (
    <div>
      <h2 className="font-sans tracking-tight text-2xl md:text-2xl text-slate-900 dark:text-white mb-2 flex items-center gap-2.5">
        <IconTarget /> <span>{t.categories.title}</span>
      </h2>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">
        {t.categories.subtitle}
      </p>

      {categories.length > 0 ? (
        <div className="space-y-3">
          {categories.map((cat, i) => {
            const isExpanded = expandedIndex === i;
            const deadlines = cat.deadlines ?? [];

            return (
              <div
                key={cat.name}
                className={`glass rounded-2xl overflow-hidden border transition-[border-color,box-shadow] duration-300 ${isExpanded
                  ? "border-violet-400/45 shadow-lg shadow-violet-500/10"
                  : "border-slate-200/70 dark:border-white/12 shadow-none hover:border-violet-400/35"
                  }`}
              >
                {/* Header Toggle */}
                <button
                  onClick={() => toggleExpand(i)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-medium text-slate-800 dark:text-slate-200 transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-800/10 group"
                >
                  <span className="text-sm sm:text-base font-medium tracking-tight text-slate-950 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors inline-flex items-center gap-1.5">
                    {cat.name}
                    {cat.hasPassword && (
                      <span title="Password required to submit" className="text-slate-400 dark:text-slate-500">
                        <IconLock />
                      </span>
                    )}
                  </span>
                  <div className="flex items-center gap-3 shrink-0">
                    {isExpanded ? <IconChevronUp /> : <IconChevronDown />}
                  </div>
                </button>

                {/* Expandable Body */}
                <div
                  className={`border-t transition-[max-height,border-color] duration-300 ease-in-out ${isExpanded ? "max-h-[500px] overflow-y-auto border-slate-100 dark:border-slate-800/80" : "max-h-0 overflow-hidden border-transparent"
                    }`}
                >
                  <div className="p-5 bg-slate-50/30 dark:bg-slate-900/10 space-y-4">
                    {cat.description && (
                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        {cat.description}
                      </p>
                    )}
                    {(() => {
                      const e = cat.eligibility;
                      const runtimeLabel = runtimeRequirementLabel(e);
                      const origin = [e?.projectOriginCity, e?.projectOriginState, e?.projectOriginCountry].filter(Boolean).join(", ");
                      const rows = [
                        runtimeLabel && { label: "Runtime", value: runtimeLabel },
                        origin && { label: "Project Origin", value: origin },
                        e?.projectTypes?.length && { label: "Project Type", value: e.projectTypes.join(", ") },
                        e?.completionDate && { label: "Completed On or After", value: e.completionDate },
                      ].filter((r): r is { label: string; value: string } => !!r);
                      if (rows.length === 0) return null;
                      return (
                        <div className="rounded-lg border border-slate-200/60 dark:border-slate-800/60 bg-white/50 dark:bg-slate-900/30 px-3.5 py-3 space-y-1.5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Eligibility</p>
                          {rows.map((r) => (
                            <div key={r.label} className="flex items-center justify-between gap-3 text-xs">
                              <span className="text-slate-500 dark:text-slate-400">{r.label}</span>
                              <span className="font-semibold text-slate-700 dark:text-slate-300 text-right">{r.value}</span>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                    <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                      {cat.deadlinesTitle || t.categories.deadlinesRatesFallback}
                    </div>
                    <div className="space-y-3">
                      {deadlines.map((dl, idx) => {
                        const dlDate = parseDate(dl.date);
                        const isPast = dlDate ? now > dlDate : false;

                        let badgeColor = "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/50 dark:border-slate-700/50";
                        if (dl.label.includes("Regular")) {
                          badgeColor = "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20";
                        } else if (dl.label.includes("Late")) {
                          badgeColor = "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20";
                        } else if (dl.label.includes("Final")) {
                          badgeColor = "bg-red/10 text-red border border-red/20";
                        }

                        return (
                          <div
                            key={idx}
                            className={`flex flex-col gap-3 p-3 rounded-lg border transition-all ${isPast
                              ? "bg-slate-100/10 dark:bg-slate-900/10 border-slate-200/20 dark:border-slate-800/20 opacity-50"
                              : "bg-white/40 dark:bg-slate-800/20 border-slate-100/50 dark:border-slate-800/50"
                              }`}
                          >
                            <div className="flex items-center justify-between w-full">
                              <div className="flex flex-col gap-0.5">
                                <span className={`font-semibold ${isPast
                                  ? "text-slate-400 dark:text-slate-600 line-through decoration-1"
                                  : "text-slate-700 dark:text-slate-300"
                                  }`}>{dl.label}</span>
                                <span className={`text-[11px] ${isPast
                                  ? "text-slate-400 dark:text-slate-600 line-through"
                                  : "text-slate-400 dark:text-slate-500"
                                  }`}>{dl.date}</span>
                              </div>
                              <span className={`px-2.5 py-1 rounded-md text-xs font-bold ${isPast
                                ? "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 line-through border border-slate-200/10 dark:border-slate-700/10"
                                : badgeColor
                                }`}>
                                {convertFee(dl.fee)}
                              </span>
                            </div>

                            {dl.subPrices && dl.subPrices.length > 0 && (
                              <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/50 space-y-1.5">
                                {dl.subPrices.map((sub, sIdx) => {
                                  let dotColor = "bg-slate-400 dark:bg-slate-600";
                                  let labelColor = "text-slate-500 dark:text-slate-400";
                                  let feeColor = "text-slate-700 dark:text-slate-300 font-semibold";

                                  if (sub.label.toLowerCase() === "premium") {
                                    dotColor = "bg-emerald-500";
                                    labelColor = "text-slate-600 dark:text-slate-300";
                                    feeColor = "text-emerald-600 dark:text-emerald-400 font-bold";
                                  } else if (sub.label.toLowerCase() === "pro") {
                                    dotColor = "bg-blue-500";
                                    labelColor = "text-slate-600 dark:text-slate-300";
                                    feeColor = "text-blue-600 dark:text-blue-400 font-bold";
                                  } else if (sub.label.toLowerCase() === "student") {
                                    dotColor = "bg-purple-500";
                                    labelColor = "text-slate-600 dark:text-slate-300";
                                    feeColor = "text-purple-600 dark:text-purple-400 font-bold";
                                  }

                                  return (
                                    <div
                                      key={sIdx}
                                      className="flex items-center justify-between text-xs py-0.5"
                                    >
                                      <div className="flex items-center gap-2">
                                        <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                                        <span className={labelColor}>{sub.label}</span>
                                      </div>
                                      <span className={isPast ? "text-slate-400 dark:text-slate-600 line-through font-medium" : feeColor}>
                                        {convertFee(sub.fee)}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {deadlines.length === 0 ? (
                      <p className="w-full text-center px-5 py-3 rounded-lg text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-100/60 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800/60">
                        {t.categories.noDeadlinesAssigned}
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSubmitCategory?.(cat.id ?? cat.name)}
                        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all shadow-md shadow-emerald-950/20 hover:shadow-emerald-900/40 duration-200"
                      >
                        <IconSend /> {t.categories.submitTo} {cat.name.split(" (")[0]}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="glass rounded-lg p-8 text-center text-slate-400 dark:text-slate-500 flex flex-col items-center justify-center gap-3">
          <IconClipboard />
          <p className="text-sm">{t.categories.comingSoon}</p>
        </div>
      )}
    </div>
  );
}
