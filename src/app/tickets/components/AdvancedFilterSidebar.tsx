"use client";

import type { CriteriaProps } from "@/lib/catalog-filters";
import { useState } from "react";
import type { Festival } from "@/lib/data";
import { FestivalCard as ShowcaseCard } from "@/components/FestivalsShowcase";
import { FeaturedFestivalCard } from "../../festivals/components/AdvancedFilterSidebar";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries, formatDict } from "@/lib/i18n/pages/buyAndSell";

type RangeSliderProps = {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
  formatValue: (val: number) => string;
  leftLabel: string;
  rightLabel: string;
};

function RangeSlider({
  label,
  min,
  max,
  step = 1,
  value,
  onChange,
  formatValue,
  leftLabel,
  rightLabel,
}: RangeSliderProps) {
  const percentage = ((value - min) / (max - min)) * 100;

  return (
    <div className="mb-6">
      <div className="flex justify-between items-center mb-3">
        <label className="block text-sm font-bold text-slate-800 dark:text-slate-200">
          {label}
        </label>
        <span className="text-xs font-semibold text-red bg-red/10 px-2 py-0.5 rounded">
          {formatValue(value)}
        </span>
      </div>
      <div className="flex justify-between text-xs text-slate-500 mb-1">
        <span>{leftLabel}</span>
        {rightLabel && <span>{rightLabel}</span>}
      </div>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-2 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-[#793ae5] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-md [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-[#793ae5] [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:shadow-md"
        style={{
          background: `linear-gradient(to right, #793ae5 ${percentage}%, var(--line) ${percentage}%)`,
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
    title: "Pro",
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
    title: "Premium",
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
    title: "Trending Now",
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
    title: "Academy Awards qualified",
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
    title: "Deals",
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
  entryFeeMax,
  onEntryFeeMaxChange,
  yearsRunningMax,
  onYearsRunningMaxChange,
  currencies,
  priceCurrency,
  onPriceCurrencyChange,
  selectedLanguage = "All Languages",
  onLanguageChange,
  spotlightFestival = null,
  featuredFestival,
}: CriteriaProps & {
  hideImages?: boolean;
  hideFeatured?: boolean;
  activeQuickFilter?: string | null;
  onQuickFilterChange?: (id: string) => void;
  entryFeeMax: number;
  onEntryFeeMaxChange: (value: number) => void;
  yearsRunningMax: number;
  onYearsRunningMaxChange: (value: number) => void;
  currencies: string[];
  priceCurrency?: string;
  onPriceCurrencyChange: (code: string) => void;
  selectedLanguage?: string;
  onLanguageChange?: (value: string) => void;
  spotlightFestival?: Festival | null;
  featuredFestival?: Festival;
}) {
  const t = usePageDict(pageDictionaries);
  return (
    <div className="w-full flex flex-col gap-6">
      {/* Basic Filters (Sliders & Selects) */}
      <div className="glass rounded-2xl p-5 border border-slate-200/80 dark:border-white/10">
        {priceCurrency && <>
          {currencies.length > 1 && <select className="mb-3 w-full bg-white dark:bg-[#12162b] dark:[color-scheme:dark] border border-slate-200 dark:border-white/12 rounded-xl text-sm p-2.5 outline-none focus:border-violet-500" aria-label="Ticket currency" value={priceCurrency} onChange={e => onPriceCurrencyChange(e.target.value)}>
            {currencies.map(code => <option key={code}>{code}</option>)}
          </select>}
          <RangeSlider
            label={`${t.sidebar.price.label} (${priceCurrency})`}
            min={0}
            max={100}
            value={entryFeeMax}
            onChange={onEntryFeeMaxChange}
            formatValue={val => val === 100 ? "All" : `≤ ${val}`}
            leftLabel="0"
            rightLabel="100+"
          />
        </>}
        <RangeSlider
          label={t.sidebar.yearsRunning.label}
          min={1}
          max={20}
          value={yearsRunningMax}
          onChange={onYearsRunningMaxChange}
          formatValue={(val) =>
            val === 20
              ? t.sidebar.yearsRunning.plus
              : formatDict(
                  val > 1
                    ? t.sidebar.yearsRunning.valuePlural
                    : t.sidebar.yearsRunning.value,
                  { value: val },
                )
          }
          leftLabel={t.sidebar.yearsRunning.left}
          rightLabel={t.sidebar.yearsRunning.right}
        />


        <hr className="border-slate-200 dark:border-white/10 my-6" />

        <SelectGroup
          label={t.sidebar.regionCountry.label}
          inputs={
            <>
              <select aria-label="Location match" value={criteria.outside ? "outside" : "inside"} onChange={e => update({ outside: e.target.value === "outside" })} className="w-[88px] shrink-0 bg-white dark:bg-[#12162b] dark:[color-scheme:dark] border border-slate-200 dark:border-white/12 rounded-xl text-xs px-2 py-2.5 outline-none focus:border-violet-500">
                <option value="inside">{t.sidebar.regionCountry.inside}</option>
                <option value="outside">{t.sidebar.regionCountry.outside}</option>
              </select>
              <select aria-label="Region or country" value={criteria.country} onChange={e => update({ country: e.target.value })} className="flex-1 min-w-0 bg-white dark:bg-[#12162b] dark:[color-scheme:dark] border border-slate-200 dark:border-white/12 rounded-xl text-xs px-2.5 py-2.5 outline-none focus:border-violet-500">
                <option value="">{t.sidebar.regionCountry.all}</option>
                {countries.map(name => <option key={name}>{name}</option>)}
              </select>
            </>
          }
        />

        <SelectGroup
          label={t.sidebar.language.label}
          inputs={
            <select
              value={selectedLanguage}
              onChange={(e) => onLanguageChange?.(e.target.value)}
              className="w-full bg-white dark:bg-[#12162b] dark:[color-scheme:dark] border border-slate-200 dark:border-white/12 rounded-xl text-sm p-2.5 outline-none focus:border-violet-500 text-slate-800 dark:text-slate-100"
            >
              <option>{t.sidebar.language.all}</option>
              <option>{t.sidebar.language.english}</option>
              <option>{t.sidebar.language.spanish}</option>
              <option>{t.sidebar.language.french}</option>
              <option>{t.sidebar.language.german}</option>
              <option>{t.sidebar.language.japanese}</option>
              <option>{t.sidebar.language.mandarin}</option>
            </select>
          }
        />

        {/* <SelectGroup
          label="Entry Deadline"
          inputs={
            <>
              <select className="w-1/3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-sm p-2 outline-none">
                <option>Before</option>
                <option>After</option>
              </select>
              <input type="date" className="w-2/3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md text-sm p-2 outline-none text-slate-800 dark:text-slate-100 dark:[color-scheme:dark]" />
            </>
          }
        /> */}

        <SelectGroup
          label={t.sidebar.eventDate.label}
          inputs={
            <>
              <select aria-label="Event date comparison" value={criteria.after ? "after" : "before"} onChange={e => update({ after: e.target.value === "after" })} className="w-[88px] shrink-0 bg-white dark:bg-[#12162b] dark:[color-scheme:dark] border border-slate-200 dark:border-white/12 rounded-xl text-xs px-2 py-2.5 outline-none focus:border-violet-500">
                <option value="before">{t.sidebar.eventDate.before}</option>
                <option value="after">{t.sidebar.eventDate.after}</option>
              </select>
              <input aria-label="Event date" value={criteria.date} onChange={e => update({ date: e.target.value })} type="date"
                className="flex-1 min-w-0 bg-white dark:bg-[#12162b] border border-slate-200 dark:border-white/12 rounded-xl text-xs px-2 py-2.5 outline-none focus:border-violet-500 text-slate-800 dark:text-slate-100 dark:scheme-dark"
              />
            </> 
          }
        />
      </div>

      {/* Quick Filters */}
      {!hideImages && (
        <div className="flex flex-col gap-2">
          <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-2 px-1">
            {t.quickFilters.heading}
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
            {t.spotlight.spotlightFestival}
          </div>
          <div className="w-full ">
            <FeaturedFestivalCard fest={spotlightFestival} />
          </div>
        </div>
      )}

      {/* Featured Festival */}
      {!hideFeatured && featuredFestival && (
        <div className="mt-4 flex flex-col gap-2">
          <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-2 px-1">
            {t.spotlight.featuredFestival}
          </div>
          <div className="w-full">
            <ShowcaseCard fest={featuredFestival} isUpcoming={false} />
          </div>
        </div>
      )}
    </div>
  );
}
