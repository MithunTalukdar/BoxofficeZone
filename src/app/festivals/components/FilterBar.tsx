"use client";

import FilterPanel from "@/components/FilterPanel";

import { useState, useRef, useEffect } from "react";

import { festivalFilters } from "@/lib/filters";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalsListing";

const { EVENT_TYPES, CATEGORIES, GENRES, SORT_OPTIONS, STATUS_OPTIONS } =
  festivalFilters;

type FilterBarProps = {
  clearExtra: () => void;
  showFilters: boolean;
  setShowFilters: (v: boolean) => void;
  selectedEventType: string[];
  setSelectedEventType: (v: string[]) => void;
  selectedCategory: string[];
  setSelectedCategory: (v: string[]) => void;
  selectedGenre: string[];
  setSelectedGenre: (v: string[]) => void;
  selectedStatus: string[];
  setSelectedStatus: (v: string[]) => void;
  sortBy: string;
  setSortBy: (v: string) => void;
  activeFilterCount: number;
  resultCount: number;
  mobileExtra?: React.ReactNode;
};

function IconFilter() {
  return (
    <svg
      className="w-4 h-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z" />
    </svg>
  );
}

function IconSort() {
  return (
    <svg
      className="w-4 h-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M3 6h18M3 12h12M3 18h6" />
    </svg>
  );
}

function IconChevronDown() {
  return (
    <svg
      className="w-3.5 h-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M19 9l-7 7-7-7" />
    </svg>
  );
}

function IconX() {
  return (
    <svg
      className="w-3.5 h-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  );
}

/* Pill selector for multiple select options */
function MultiPillRow({
  label,
  options,
  value,
  onChange,
  getLabel,
}: {
  label: string;
  options: string[];
  value: string[];
  onChange: (v: string[]) => void;
  getLabel?: (opt: string) => string;
}) {
  const handleToggle = (opt: string) => {
    if (opt === "All") {
      onChange(["All"]);
    } else {
      let next = value.filter((v) => v !== "All");
      if (next.includes(opt)) {
        next = next.filter((v) => v !== opt);
        if (next.length === 0) {
          next = ["All"];
        }
      } else {
        next.push(opt);
      }
      onChange(next);
    }
  };

  return (
    <div>
      <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 block">
        {label}
      </label>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const isActive = value.includes(opt);
          return (
            <button
              key={opt}
              aria-pressed={isActive}
              onClick={() => handleToggle(opt)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 border cursor-pointer ${
                isActive
                  ? "bg-red text-white border-red shadow-sm"
                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-red/40 hover:text-red"
              }`}
            >
              {getLabel ? getLabel(opt) : opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function FilterBar(props: FilterBarProps) {
  const t = usePageDict(pageDictionaries);
  const {
    showFilters,
    clearExtra,
    setShowFilters,
    selectedEventType,
    setSelectedEventType,
    selectedCategory,
    setSelectedCategory,
    selectedGenre,
    setSelectedGenre,
    selectedStatus,
    setSelectedStatus,
    sortBy,
    setSortBy,
    activeFilterCount,
    resultCount,
    mobileExtra,
  } = props;

  const [isSortOpen, setIsSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (sortRef.current && !sortRef.current.contains(event.target as Node)) {
        setIsSortOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleStatusToggle = (val: string) => {
    if (val === "All") {
      setSelectedStatus(["All"]);
    } else {
      let next = selectedStatus.filter((v) => v !== "All");
      if (next.includes(val)) {
        next = next.filter((v) => v !== val);
        if (next.length === 0) {
          next = ["All"];
        }
      } else {
        next.push(val);
      }
      setSelectedStatus(next);
    }
  };

  const clearAll = () => {
    clearExtra();
    setSelectedEventType(["All"]);
    setSelectedCategory(["All"]);
    setSelectedGenre(["All"]);
    setSelectedStatus(["All"]);
  };

  return (
    <div>
      {/* Unified Frosted Glass Toolbar Dock */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.1] bg-white/75 dark:bg-[#0b0f22]/78 backdrop-blur-xl px-3.5 py-2.5 shadow-[0_14px_38px_-22px_rgba(15,23,42,0.2)] dark:shadow-[0_18px_46px_-22px_rgba(0,0,0,0.65)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
          <button
            aria-expanded={showFilters}
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 border ${
              showFilters
                ? "bg-linear-to-r from-[#6d28d9] to-[#c026d3] text-white border-violet-400/50 shadow-[0_6px_18px_rgba(124,58,237,0.35)]"
                : "bg-slate-100/80 dark:bg-white/[0.05] text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-white/12 hover:border-violet-400/60"
            }`}
          >
            <IconFilter />
            {t.filterBar.filtersButton}
            {activeFilterCount > 0 && (
              <span className="ml-0.5 w-5 h-5 rounded-full bg-violet-600 text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Status pills (always visible on md+) */}
          <div className="hidden md:flex items-center gap-1 flex-wrap">
            {STATUS_OPTIONS.map((s) => {
              const isActive = selectedStatus.includes(s.value);
              return (
                <button
                  key={s.value}
                  onClick={() => handleStatusToggle(s.value)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 border cursor-pointer whitespace-nowrap ${
                    isActive
                      ? "bg-linear-to-r from-[#6d28d9] via-[#7c3aed] to-[#db2777] text-white border-violet-400/40 shadow-[0_4px_14px_rgba(124,58,237,0.35)] font-bold"
                      : "text-slate-600 dark:text-slate-300 border-transparent hover:bg-slate-100/80 dark:hover:bg-white/[0.06] hover:text-violet-700 dark:hover:text-white"
                  }`}
                >
                  {t.filterOptions.status[s.value as keyof typeof t.filterOptions.status] ?? s.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2.5 ml-auto">
          <span className="text-[11.5px] font-bold text-violet-700 dark:text-violet-200 hidden sm:inline-flex items-center gap-1.5 rounded-full border border-violet-500/20 dark:border-violet-400/20 bg-violet-500/[0.06] dark:bg-violet-500/12 px-3 py-1 tabular-nums">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
            {resultCount} {resultCount !== 1 ? t.filterBar.festivalPlural : t.filterBar.festivalSingular}
          </span>

          {/* Sort dropdown */}
          <div className="relative" ref={sortRef}>
            <button
              aria-expanded={isSortOpen}
              onClick={() => setIsSortOpen(!isSortOpen)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100/80 dark:bg-white/[0.05] text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-white/12 hover:border-violet-400/60 transition-all whitespace-nowrap"
            >
              <IconSort />
              <span className="hidden sm:inline">
                {t.filterOptions.sort[sortBy as keyof typeof t.filterOptions.sort] ??
                  SORT_OPTIONS.find((o) => o.value === sortBy)?.label}
              </span>
              <IconChevronDown />
            </button>
            {isSortOpen && (
              <div className="absolute right-0 top-full mt-2 w-52 bg-white/95 dark:bg-[#0d1126]/95 backdrop-blur-xl border border-slate-200/80 dark:border-white/15 rounded-2xl shadow-2xl transition-all duration-200 z-30 p-1.5 animate-[fadeSlide_0.2s_ease]">
                {SORT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => {
                      setSortBy(opt.value);
                      setIsSortOpen(false);
                    }}
                    className={`w-full flex items-center justify-between text-left px-3 py-2 rounded-xl text-sm transition-colors ${
                      sortBy === opt.value
                        ? "text-violet-700 dark:text-violet-200 font-bold bg-violet-500/12"
                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                    }`}
                  >
                    <span>{t.filterOptions.sort[opt.value as keyof typeof t.filterOptions.sort] ?? opt.label}</span>
                    {sortBy === opt.value && <span className="h-1.5 w-1.5 rounded-full bg-violet-500 dark:bg-cyan-400" aria-hidden="true" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Expandable filter panel */}
      {showFilters && (
        <FilterPanel label={t.filterBar.filterFestivals} close={() => setShowFilters(false)}>
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-800 dark:text-white">
              {t.filterBar.filterFestivals}
            </span>
            {activeFilterCount > 0 && (
              <button
                onClick={clearAll}
                className="flex items-center gap-1 text-xs text-red font-semibold hover:underline"
              >
                <IconX /> {t.filterBar.clearAll}
              </button>
            )}
          </div>

          <MultiPillRow
            label={t.filterBar.eventType}
            options={EVENT_TYPES}
            value={selectedEventType}
            onChange={setSelectedEventType}
            getLabel={(opt) => t.filterOptions.eventTypes[opt as keyof typeof t.filterOptions.eventTypes] ?? opt}
          />
          <MultiPillRow
            label={t.filterBar.category}
            options={CATEGORIES}
            value={selectedCategory}
            onChange={setSelectedCategory}
            getLabel={(opt) => t.filterOptions.categories[opt as keyof typeof t.filterOptions.categories] ?? opt}
          />
          <MultiPillRow
            label={t.filterBar.genre}
            options={GENRES}
            value={selectedGenre}
            onChange={setSelectedGenre}
            getLabel={(opt) => t.filterOptions.genres[opt as keyof typeof t.filterOptions.genres] ?? opt}
          />

          {/* Status on mobile (hidden on md+) */}
          <div className="md:hidden">
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 block">
              {t.filterBar.statusLabel}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {STATUS_OPTIONS.map((s) => {
                const isActive = selectedStatus.includes(s.value);
                return (
                  <button
                    key={s.value}
                    onClick={() => handleStatusToggle(s.value)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 border cursor-pointer ${
                      isActive
                        ? "bg-red text-white border-red shadow-sm"
                        : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-red/40 hover:text-red"
                    }`}
                  >
                    {t.filterOptions.status[s.value as keyof typeof t.filterOptions.status] ?? s.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Advanced Filters on mobile (hidden on lg+) */}
          {mobileExtra && (
            <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 pt-4">
              {mobileExtra}
            </div>
          )}

          {/* Save / Close Button */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              onClick={() => setShowFilters(false)}
              className="w-full py-3 bg-red text-white text-sm font-bold rounded-lg hover:opacity-90 transition-opacity"
            >
              {t.filterBar.saveFilters}
            </button>
          </div>
        </FilterPanel>
      )}
    </div>
  );
}
