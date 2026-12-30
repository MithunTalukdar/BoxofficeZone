"use client";

import FilterPanel from "@/components/FilterPanel";

import { useState, useRef, useEffect } from "react";
import { projectFilters } from "@/lib/filters";
import { useProjectTaxonomy } from "@/lib/useProjectTaxonomy";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/projectsListing";

const { SORT_OPTIONS, STATUS_OPTIONS } = projectFilters;

type FilterBarProps = {
  showFilters: boolean;
  setShowFilters: (v: boolean) => void;
  selectedProjectType: string[];
  setSelectedProjectType: (v: string[]) => void;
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
  labels,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  labels?: string[];
  value: string[];
  onChange: (v: string[]) => void;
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
        {options.map((opt, idx) => {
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
              {labels?.[idx] ?? opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function FilterBar(props: FilterBarProps) {
  const t = usePageDict(pageDictionaries);
  const taxonomy = useProjectTaxonomy();
  const PROJECT_TYPES = ["All", ...taxonomy.projectTypes];
  // Categories / genres narrow to the selected project type(s).
  const CATEGORIES = ["All", ...taxonomy.categoriesFor(props.selectedProjectType)];
  const GENRES = ["All", ...taxonomy.genresFor(props.selectedProjectType)];
  const handleProjectTypeChange = (types: string[]) => {
    props.setSelectedProjectType(types);
    const keep = (picked: string[], allowed: string[]) => {
      const kept = picked.filter((x) => x === "All" || allowed.includes(x));
      return kept.length > 0 ? kept : ["All"];
    };
    props.setSelectedCategory(keep(props.selectedCategory, taxonomy.categoriesFor(types)));
    props.setSelectedGenre(keep(props.selectedGenre, taxonomy.genresFor(types)));
  };
  const {
    showFilters,
    setShowFilters,
    selectedProjectType,
    setSelectedProjectType,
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
    setSelectedProjectType(["All"]);
    setSelectedCategory(["All"]);
    setSelectedGenre(["All"]);
    setSelectedStatus(["All"]);
  };

  return (
    <div>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            aria-expanded={showFilters}
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 border ${
              showFilters
                ? "bg-red text-white border-red"
                : "glass text-slate-700 dark:text-slate-300 hover:border-red/40"
            }`}
          >
            <IconFilter />
            {t.filterBar.filters}
            {activeFilterCount > 0 && (
              <span className="ml-1 w-5 h-5 rounded-full bg-white/20 text-[10px] font-bold flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Status pills (always visible) */}
          <div className="hidden md:flex items-center gap-1.5 flex-wrap">
            {STATUS_OPTIONS.map((s) => {
              const isActive = selectedStatus.includes(s.value);
              return (
                <button
                  key={s.value}
                  onClick={() => handleStatusToggle(s.value)}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all duration-200 border cursor-pointer ${
                    isActive
                      ? "bg-red/10 text-red border-red/30 font-bold"
                      : "text-slate-500 dark:text-slate-400 border-transparent hover:text-red"
                  }`}
                >
                  {t.filterBar.statusLabels[s.value as keyof typeof t.filterBar.statusLabels] ?? s.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-400 font-medium hidden sm:block">
            {resultCount === 1
              ? t.filterBar.resultCountOne.replace("{count}", String(resultCount))
              : t.filterBar.resultCountOther.replace("{count}", String(resultCount))}
          </span>

          {/* Sort dropdown */}
          <div className="relative" ref={sortRef}>
            <button
              aria-expanded={isSortOpen}
              onClick={() => setIsSortOpen(!isSortOpen)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold glass text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-red/40 transition-all"
            >
              <IconSort />
              <span className="hidden sm:inline">
                {t.filterBar.sortLabels[sortBy as keyof typeof t.filterBar.sortLabels] ?? SORT_OPTIONS.find((o) => o.value === sortBy)?.label}
              </span>
              <IconChevronDown />
            </button>
            {isSortOpen && (
              <div className="absolute right-0 top-full mt-1 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl transition-all duration-200 z-30 p-1 animate-[fadeSlide_0.2s_ease]">
                {SORT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => {
                      setSortBy(opt.value);
                      setIsSortOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
                      sortBy === opt.value
                        ? "text-red font-semibold bg-red/5"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800"
                    }`}
                  >
                    {t.filterBar.sortLabels[opt.value as keyof typeof t.filterBar.sortLabels] ?? opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Expandable filter panel */}
      {showFilters && (
        <FilterPanel label={t.filterBar.filterProjects} close={() => setShowFilters(false)}>
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-slate-800 dark:text-white">
              {t.filterBar.filterProjects}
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
            label={t.filterBar.projectType}
            options={PROJECT_TYPES}
            labels={t.filterBar.projectTypeLabels}
            value={selectedProjectType}
            onChange={handleProjectTypeChange}
          />
          <MultiPillRow
            label={t.filterBar.category}
            options={CATEGORIES}
            labels={t.filterBar.categoryLabels}
            value={selectedCategory}
            onChange={setSelectedCategory}
          />
          <MultiPillRow
            label={t.filterBar.genre}
            options={GENRES}
            labels={t.filterBar.genreLabels}
            value={selectedGenre}
            onChange={setSelectedGenre}
          />

          {/* Status on mobile (hidden on md+) */}
          <div className="md:hidden">
            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 block">
              {t.filterBar.status}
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
                    {t.filterBar.statusLabels[s.value as keyof typeof t.filterBar.statusLabels] ?? s.label}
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
