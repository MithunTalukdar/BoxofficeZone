"use client";

import { useState } from "react";
import Link from "next/link";
import type { Project } from "@/lib/data";
import { MembershipBadge } from "@/components/MembershipBadge";
import { useProjectTaxonomy } from "@/lib/useProjectTaxonomy";
import { COUNTRIES, MAJOR_LANGUAGES } from "@/lib/geo-lists";
import SearchableSelect from "./SearchableSelect";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/projectsListing";

function IconStar() {
  return (
    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  );
}

type RangeSliderProps = {
  label: string;
  min: number;
  max: number;
  step?: number;
  defaultValue: number;
  formatValue: (val: number) => string;
  leftLabel: string;
  rightLabel: string;
  value?: number;
  onChange?: (val: number) => void;
};

function RangeSlider({
  label,
  min,
  max,
  step = 1,
  defaultValue,
  formatValue,
  leftLabel,
  rightLabel,
  value,
  onChange,
}: RangeSliderProps) {
  const [localVal, setLocalVal] = useState(defaultValue);
  const val = value !== undefined ? value : localVal;
  const setVal = onChange ? onChange : setLocalVal;
  const percentage = ((val - min) / (max - min)) * 100;

  return (
    <div className="mb-6">
      <div className="flex justify-between items-center mb-3">
        <label className="block text-sm font-bold text-slate-800 dark:text-slate-200">
          {label}
        </label>
        <span className="text-xs font-semibold text-red bg-red/10 px-2 py-0.5 rounded">
          {formatValue(val)}
        </span>
      </div>
      <div className="flex justify-between text-xs text-slate-500 mb-1">
        <span>{leftLabel}</span>
        {rightLabel && <span>{rightLabel}</span>}
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={val}
        onChange={(e) => setVal(Number(e.target.value))}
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
    id: "verified",
    icon: (
      <svg
        className="w-4 h-4 text-emerald-500"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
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
    id: "short",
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
          d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
    ),
  },
  {
    id: "featured",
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
          d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"
        />
      </svg>
    ),
  },
];

export default function AdvancedFilterSidebar({
  hideImages = false,
  hideFeatured = false,
  activeQuickFilter = null,
  onQuickFilterChange,
  maxDuration,
  setMaxDuration,
  maxAge,
  setMaxAge,
  country = "",
  setCountry,
  language = "",
  setLanguage,
  projectType = "All",
  setProjectType,
  spotlightProject = null,
  featuredProjects = [],
}: {
  hideImages?: boolean;
  hideFeatured?: boolean;
  activeQuickFilter?: string | null;
  onQuickFilterChange?: (id: string) => void;
  maxDuration?: number;
  setMaxDuration?: (val: number) => void;
  maxAge?: number;
  setMaxAge?: (val: number) => void;
  country?: string;
  setCountry?: (val: string) => void;
  language?: string;
  setLanguage?: (val: string) => void;
  projectType?: string;
  setProjectType?: (val: string) => void;
  spotlightProject?: Project | null;
  featuredProjects?: Project[];
}) {
  const t = usePageDict(pageDictionaries);
  const { projectTypes } = useProjectTaxonomy();
  return (
    <div className="w-full flex flex-col gap-6">
      {/* Basic Filters (Sliders & Selects) */}
      <div className="glass rounded-2xl p-5 border border-slate-200/80 dark:border-white/10">
        <RangeSlider
          label={t.advancedFilterSidebar.durationLabel}
          min={0}
          max={180}
          defaultValue={180}
          step={5}
          formatValue={(val) => (val === 180 ? t.advancedFilterSidebar.durationAny : t.advancedFilterSidebar.durationUpTo.replace("{value}", String(val)))}
          leftLabel={t.advancedFilterSidebar.durationLeft}
          rightLabel={t.advancedFilterSidebar.durationRight}
          value={maxDuration}
          onChange={setMaxDuration}
        />
        <RangeSlider
          label={t.advancedFilterSidebar.ageLabel}
          min={0}
          max={100}
          defaultValue={100}
          step={1}
          formatValue={(val) =>
            val >= 100
              ? t.advancedFilterSidebar.ageAny
              : val === 0
                ? t.advancedFilterSidebar.ageNew
                : (val === 1 ? t.advancedFilterSidebar.ageUpToYear : t.advancedFilterSidebar.ageUpToYears).replace("{value}", String(val))
          }
          leftLabel={t.advancedFilterSidebar.ageLeft}
          rightLabel={t.advancedFilterSidebar.ageRight}
          value={maxAge}
          onChange={setMaxAge}
        />

        <hr className="border-slate-200 dark:border-white/10 my-6" />

        <SelectGroup
          label={t.advancedFilterSidebar.countryLabel}
          inputs={
            <SearchableSelect
              value={country}
              onChange={(v) => setCountry?.(v)}
              options={COUNTRIES}
              placeholder={t.advancedFilterSidebar.allCountries}
              searchPlaceholder={t.advancedFilterSidebar.searchCountries}
            />
          }
        />

        <SelectGroup
          label={t.advancedFilterSidebar.languageLabel}
          inputs={
            <SearchableSelect
              value={language}
              onChange={(v) => setLanguage?.(v)}
              options={MAJOR_LANGUAGES}
              placeholder={t.advancedFilterSidebar.allLanguages}
              searchPlaceholder={t.advancedFilterSidebar.searchLanguages}
            />
          }
        />

        <SelectGroup
          label={t.advancedFilterSidebar.projectTypeLabel}
          inputs={
            <select
              value={projectType}
              onChange={(e) => setProjectType?.(e.target.value)}
              className="w-full bg-white dark:bg-[#12162b] dark:[color-scheme:dark] border border-slate-200 dark:border-white/12 rounded-xl text-sm p-2.5 outline-none focus:border-violet-500"
            >
              {["All", ...projectTypes].map((pt) => <option key={pt} value={pt}>{pt === "All" ? t.advancedFilterSidebar.allTypes : pt}</option>)}
            </select>
          }
        />
      </div>

      {/* Quick Filters */}
      {!hideImages && (
        <div className="flex flex-col gap-2">
          <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-2 px-1">
            {t.advancedFilterSidebar.quickFiltersHeading}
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
                  {t.advancedFilterSidebar.quickFilterTitles[f.id as keyof typeof t.advancedFilterSidebar.quickFilterTitles]}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Spotlight Project */}
      {!hideFeatured && spotlightProject && (
        <div className="mt-2 flex flex-col gap-2">
          <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-2 px-1">
            {t.advancedFilterSidebar.spotlightProject}
          </div>
          <div className="w-full">
            <FeaturedProjectCard project={spotlightProject} size="xlarge" />
          </div>
        </div>
      )}

      {/* Featured Projects */}
      {!hideFeatured && featuredProjects.length > 0 && (
        <div className="mt-1 flex flex-col gap-2">
          <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-2 px-1">
            {t.advancedFilterSidebar.featuredProjects}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {featuredProjects.slice(0, 2).map((p) => (
              <FeaturedProjectCard key={p.id} project={p} size="small" />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function FeaturedProjectCard({
  project,
  size = "large",
}: {
  project: Project;
  size?: "large" | "small" | "xlarge";
}) {
  const t = usePageDict(pageDictionaries);
  const isSmall = size === "small";
  const isXLarge = size === "xlarge";
  return (
    <Link
      href={`/projects/${project.slug ?? project.id}`}
      className="group relative w-full overflow-hidden rounded-lg glass transition-all duration-300 hover:shadow-lg hover:shadow-red/5 block"
    >
      <div
        className={`relative w-full overflow-hidden ${isSmall ? "aspect-[1.6/1.65]" : isXLarge ? "aspect-[1.6/1.85]" : "aspect-[1.6/1.9]"}`}
      >
        {project.coverImage ? (
          <img
            src={project.coverImage}
            alt={project.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 text-slate-300 px-3 text-center">
            <span className="text-xs font-semibold line-clamp-2 opacity-80">{project.title}</span>
          </div>
        )}
        {project.isSponsored && (
          <div
            className={`absolute ${isSmall ? "-left-6 top-3.5" : isXLarge ? "-left-7 top-5" : "-left-5 top-4.5"} z-10 -rotate-45 pointer-events-none`}
          >
            <span
              className={`flex ${isSmall ? "min-w-20 px-1.5 py-0.5 text-[5.5px]" : isXLarge ? "min-w-32 px-4 py-2 text-[9px]" : "min-w-24 px-2.5 py-1 text-[7px]"} items-center justify-center gap-1 bg-linear-to-r from-[#8a6110] via-[#b8860b] to-[#e0b84d] font-black tracking-[0.15em] text-white shadow-lg`}
            >
              <IconStar />
              {t.projectCard.sponsored}
            </span>
          </div>
        )}
      </div>
      {isSmall && (
        <div className="p-2.5 space-y-1">
          <div>
            <h4 className="text-xs font-bold leading-tight text-slate-900 dark:text-white truncate">
              {project.title}
            </h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {project.creatorName}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 pt-0.5">
            <span className="rounded-full border border-red/15 bg-red/5 px-1.5 py-0.5 text-[7px] font-semibold uppercase tracking-widest text-red truncate max-w-27.5">
              {project.category}
            </span>
            {project.membership && (
              <MembershipBadge membership={project.membership} size="xs" />
            )}
          </div>
        </div>
      )}
    </Link>
  );
}
