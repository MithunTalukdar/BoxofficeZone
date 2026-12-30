"use client";

import type { CriteriaProps } from "@/lib/catalog-filters";
import { useState } from "react";
import Link from "next/link";
import { type Festival } from "@/lib/data";
import { FestivalCard as ShowcaseCard } from "@/components/FestivalsShowcase";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalsListing";

function IconStar() {
  return (
    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  );
}

// Simple image-only card for the sidebar Spotlight slot — the "Featured"
// slot below still uses the full ShowcaseCard.
export function FeaturedFestivalCard({ fest }: { fest: Festival }) {
  return (
    <Link
      href={`/festivals/${fest.slug ?? fest.id}`}
      className="group relative w-full overflow-hidden rounded-lg glass transition-all duration-300 hover:shadow-lg hover:shadow-red/5 block"
    >
      <div className="relative w-full aspect-[1.6/1.85] overflow-hidden">
        {fest.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={fest.image}
            alt={fest.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-2xl font-bold text-slate-400">
            {fest.name[0]?.toUpperCase() ?? "?"}
          </div>
        )}
        {fest.isSponsored && (
          <div className="absolute -left-7 top-5 z-10 -rotate-45 pointer-events-none">
            <span className="flex min-w-32 px-4 py-2 text-[9px] items-center justify-center gap-1 bg-linear-to-r from-[#8a6110] via-[#b8860b] to-[#e0b84d] font-black tracking-[0.15em] text-white shadow-lg">
              <IconStar />
              SPONSORED
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}

type RangeSliderProps = {
  label: string;
  min: number;
  max: number;
  step?: number;
  val: number;
  setVal: (value: number) => void;
  formatValue: (val: number) => string;
  leftLabel: string;
  rightLabel: string;
};

function RangeSlider({
  label,
  min,
  max,
  step = 1,
  val, setVal,
  formatValue,
  leftLabel,
  rightLabel,
}: RangeSliderProps) {
  const percentage = ((val - min) / (max - min)) * 100;

  return (
    <div className="mb-6">
      <div className="flex justify-between items-center mb-3">
        <label className="block text-[13px] font-bold text-slate-800 dark:text-slate-100">
          {label}
        </label>
        <span className="text-[11px] font-bold text-violet-700 dark:text-violet-200 bg-violet-500/10 dark:bg-violet-500/20 border border-violet-500/20 dark:border-violet-400/25 px-2.5 py-0.5 rounded-full tabular-nums">
          {formatValue(val)}
        </span>
      </div>
      <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1.5 tabular-nums">
        <span>{leftLabel}</span>
        {rightLabel && <span>{rightLabel}</span>}
      </div>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={val}
        onChange={(e) => setVal(Number(e.target.value))}
        className="w-full h-2 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-[#8b5cf6] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(168,85,247,0.6)] [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-[#8b5cf6] [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:shadow-[0_0_10px_rgba(168,85,247,0.6)]"
        style={{
          background: `linear-gradient(to right, #7c3aed 0%, #d946ef ${Math.max(0, percentage * 0.7)}%, #22d3ee ${percentage}%, var(--line) ${percentage}%)`,
        }}
      />
    </div>
  );
}

function SelectGroup({
  label,
  inputs,
  defaultOpen = true,
}: {
  label: string;
  inputs: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="mb-5">
      <button
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-200 mb-3 hover:text-red transition-colors"
      >
        <svg
          className={`w-4 h-4 transition-transform duration-200 ${isOpen ? "" : "-rotate-90"}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path d="M19 9l-7 7-7-7" />
        </svg>
        {label}
      </button>
      {isOpen && <div className="flex gap-2">{inputs}</div>}
    </div>
  );
}

export const QUICK_FILTERS = [
  {
    id: "pro",
    icon: (
      <svg
        className="w-4 h-4 text-blue-500"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M13 10V3L4 14h7v7l9-11h-7z"
        />
      </svg>
    ),
  },
  {
    id: "premium",
    icon: (
      <svg
        className="w-4 h-4 text-amber-500"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M5 8l4 4 3-6 3 6 4-4v12H5V8z"
        />
      </svg>
    ),
  },
  {
    id: "trending",
    icon: (
      <svg
        className="w-4 h-4 text-orange-500"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9.879 16.121A3 3 0 1012.015 11L11 14H9c0 .768.293 1.536.879 2.121z"
        />
      </svg>
    ),
  },
  {
    id: "academy",
    icon: (
      <svg
        className="w-4 h-4 text-yellow-500"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M8 7H5a2 2 0 00-2 2v1a2 2 0 002 2h3m10-5h3a2 2 0 012 2v1a2 2 0 01-2 2h-3m-3 7v3m-3-3h6m-1.5-12H8.5v8a3.5 3.5 0 007 0V7z"
        />
      </svg>
    ),
  },
  {
    id: "deals",
    icon: (
      <svg
        className="w-4 h-4 text-pink-500"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
        />
      </svg>
    ),
  },
];

export default function AdvancedFilterSidebar({
  criteria, countries, update,
  hideImages = false,
  hideFeatured = false,
  activeQuickFilter = null,
  onQuickFilterChange,
  spotlightFestival = null,
  featuredFestivals = [],
}: CriteriaProps & {
  hideImages?: boolean;
  hideFeatured?: boolean;
  activeQuickFilter?: string | null;
  onQuickFilterChange?: (id: string) => void;
  spotlightFestival?: Festival | null;
  featuredFestivals?: Festival[];
}) {
  const t = usePageDict(pageDictionaries);
  return (
    <div className="w-full flex flex-col gap-6">
      {/* Basic Filters (Sliders & Selects) */}
      <div className="cinema-card-holo relative overflow-hidden glass rounded-[22px] p-5 border border-slate-200/80 dark:border-white/[0.1] bg-white/75 dark:bg-[#0b0f22]/75 backdrop-blur-xl shadow-[0_18px_46px_-24px_rgba(15,23,42,0.18)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-violet-500/65 to-transparent"
        />
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-violet-700 dark:text-violet-300 mb-5">
          <span className="h-1.5 w-1.5 rounded-full bg-violet-500 dark:bg-cyan-400 shadow-[0_0_8px_rgba(139,92,246,0.85)]" aria-hidden="true" />
          Filter Controls
        </div>
        <RangeSlider
          label={t.advancedFilter.entryFeesLabel}
          min={0}
          max={100}
          val={criteria.fee} setVal={value => update({ fee: value })}
          formatValue={(val) =>
            val === 100
              ? t.advancedFilter.entryFeesMax
              : `${t.advancedFilter.entryFeesUpToPrefix}${val}`
          }
          leftLabel={t.advancedFilter.entryFeesLeft}
          rightLabel={t.advancedFilter.entryFeesRight}
        />
        <RangeSlider
          label={t.advancedFilter.yearsRunningLabel}
          min={1}
          max={20}
          val={criteria.years} setVal={value => update({ years: value })}
          formatValue={(val) =>
            val === 20
              ? t.advancedFilter.yearsRunningMax
              : `${val} ${val > 1 ? t.advancedFilter.yearPlural : t.advancedFilter.yearSingular}`
          }
          leftLabel={t.advancedFilter.yearsRunningLeft}
          rightLabel={t.advancedFilter.yearsRunningRight}
        />
        <RangeSlider
          label={t.advancedFilter.projectRuntimeLabel}
          min={0}
          max={120}
          val={criteria.runtime} setVal={value => update({ runtime: value })}
          step={5}
          formatValue={(val) =>
            val === 120
              ? t.advancedFilter.projectRuntimeAny
              : `${t.advancedFilter.projectRuntimeUpToPrefix}${val}${t.advancedFilter.projectRuntimeMinsSuffix}`
          }
          leftLabel={t.advancedFilter.projectRuntimeLeft}
          rightLabel={t.advancedFilter.projectRuntimeRight}
        />

        <hr className="border-slate-200 dark:border-white/10 my-6" />

        <SelectGroup
          label={t.advancedFilter.regionCountryLabel}
          inputs={
            <>
              <select aria-label="Location match" value={criteria.outside ? "outside" : "inside"} onChange={e => update({ outside: e.target.value === "outside" })} className="w-[88px] shrink-0 bg-white dark:bg-[#12162b] dark:[color-scheme:dark] border border-slate-200 dark:border-white/12 rounded-xl text-xs px-2 py-2.5 outline-none focus:border-violet-500">
                <option value="inside">{t.advancedFilter.regionInside}</option>
                <option value="outside">{t.advancedFilter.regionOutside}</option>
              </select>
              <select aria-label="Region or country" value={criteria.country} onChange={e => update({ country: e.target.value })} className="flex-1 min-w-0 bg-white dark:bg-[#12162b] dark:[color-scheme:dark] border border-slate-200 dark:border-white/12 rounded-xl text-xs px-2.5 py-2.5 outline-none focus:border-violet-500">
                <option value="">{t.advancedFilter.countryAll}</option>
                {countries.map(name => <option key={name}>{name}</option>)}
              </select>
            </>
          }
        />

        <SelectGroup
          label={t.advancedFilter.completionDateLabel}
          inputs={
            <select aria-label={t.advancedFilter.completionDateLabel} value={criteria.completion} onChange={e => update({ completion: Number(e.target.value) })} className="w-full bg-white dark:bg-[#12162b] dark:[color-scheme:dark] border border-slate-200 dark:border-white/12 rounded-xl text-sm p-2.5 outline-none focus:border-violet-500">
              <option value="0">{t.advancedFilter.completionDateAll}</option>
              <option value="1">{t.advancedFilter.completionDateLast1Year}</option>
              <option value="5">{t.advancedFilter.completionDateLast5Years}</option>
            </select>
          }
        />

        <SelectGroup
          label={t.advancedFilter.entryDeadlineLabel}
          inputs={
            <>
              <select aria-label="Entry deadline comparison" value={criteria.later ? "after" : "before"} onChange={e => update({ later: e.target.value === "after" })} className="w-[88px] shrink-0 bg-white dark:bg-[#12162b] dark:[color-scheme:dark] border border-slate-200 dark:border-white/12 rounded-xl text-xs px-2 py-2.5 outline-none focus:border-violet-500">
                <option value="before">{t.advancedFilter.before}</option>
                <option value="after">{t.advancedFilter.after}</option>
              </select>
              <input aria-label="Entry deadline" value={criteria.deadline} onChange={e => update({ deadline: e.target.value })} type="date"
                className="flex-1 min-w-0 bg-white dark:bg-[#12162b] border border-slate-200 dark:border-white/12 rounded-xl text-xs px-2 py-2.5 outline-none focus:border-violet-500 text-slate-800 dark:text-slate-100 dark:[color-scheme:dark]"
              />
            </>
          }
        />

        <SelectGroup
          label={t.advancedFilter.eventDateLabel}
          inputs={
            <>
              <select aria-label="Event date comparison" value={criteria.after ? "after" : "before"} onChange={e => update({ after: e.target.value === "after" })} className="w-[88px] shrink-0 bg-white dark:bg-[#12162b] dark:[color-scheme:dark] border border-slate-200 dark:border-white/12 rounded-xl text-xs px-2 py-2.5 outline-none focus:border-violet-500">
                <option value="before">{t.advancedFilter.before}</option>
                <option value="after">{t.advancedFilter.after}</option>
              </select>
              <input aria-label="Event date" value={criteria.date} onChange={e => update({ date: e.target.value })} type="date"
                className="flex-1 min-w-0 bg-white dark:bg-[#12162b] border border-slate-200 dark:border-white/12 rounded-xl text-xs px-2 py-2.5 outline-none focus:border-violet-500 text-slate-800 dark:text-slate-100 dark:[color-scheme:dark]"
              />
            </>
          }
        />
      </div>

      {/* Quick Filters */}
      {!hideImages && (
        <div className="flex flex-col gap-2">
          <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-2 px-1">
            {t.advancedFilter.quickFiltersHeading}
          </div>
          {QUICK_FILTERS.map((f) => {
            const isActive = activeQuickFilter === f.id;
            return (
              <button
                key={f.id}
                onClick={() => onQuickFilterChange?.(f.id)}
                className={`flex items-center gap-3 w-full text-left px-4 py-3 rounded-lg border transition-all duration-200 group ${
                  isActive
                    ? "bg-red/5 border-red ring-1 ring-red"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-red/40 hover:shadow-sm"
                }`}
              >
                <div
                  className={`flex items-center justify-center w-8 h-8 rounded-full transition-transform duration-200 group-hover:scale-110 ${
                    isActive ? "bg-red/10" : "bg-slate-50 dark:bg-slate-800"
                  }`}
                >
                  {f.icon}
                </div>
                <span
                  className={`text-sm font-semibold transition-colors ${
                    isActive
                      ? "text-red"
                      : "text-slate-700 dark:text-slate-300 group-hover:text-red"
                  }`}
                >
                  {t.quickFilters[f.id as keyof typeof t.quickFilters]}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Spotlight Festival */}
      {!hideFeatured && spotlightFestival && (
        <div className="mt-2 flex flex-col gap-2">
          <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-2 px-1">
            {t.advancedFilter.spotlightFestivalHeading}
          </div>
          <div className="w-full">
            <FeaturedFestivalCard fest={spotlightFestival} />
          </div>
        </div>
      )}

      {/* Featured Festivals */}
      {!hideFeatured && featuredFestivals.length > 0 && (
        <div className="mt-4 flex flex-col gap-3">
          <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-2 px-1">
            {t.advancedFilter.featuredFestivalsHeading}
          </div>
          {featuredFestivals.map((fest) => (
            <ShowcaseCard key={fest.id} fest={fest} isUpcoming={false} />
          ))}
        </div>
      )}
    </div>
  );
}
