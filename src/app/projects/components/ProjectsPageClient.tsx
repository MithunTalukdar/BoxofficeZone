"use client";

import { useState, useMemo, Fragment, useEffect } from "react";
import { ListingSkeleton, PanelSkeleton } from "@/components/Skeletons";
import { SearchX } from "lucide-react";
import CatalogError from "@/components/CatalogError";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import type { Project } from "@/lib/data";
import ProjectCard from "./ProjectCard";
import SponsoredGrid from "./SponsoredGrid";
import FilterBar from "./FilterBar";
import AdvancedFilterSidebar, { QUICK_FILTERS } from "./AdvancedFilterSidebar";
import PromoCard from "./PromoCard";
import { useUser } from "@/context/UserContext";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/projectsListing";

const PAGE_SIZE = 25;

type ProjectsMeta = { page: number; pageSize: number; total: number; totalPages: number };

export default function FestivalsPageClient() {
  //protect creator view
  const { user } = useUser();
  const t = usePageDict(pageDictionaries);

  useEffect(() => {
    if (user?.role === "creator") {
      window.location.href = "/";
    }
  }, [user]);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProjectType, setSelectedProjectType] = useState<string[]>(["All"]);
  const [selectedCategory, setSelectedCategory] = useState<string[]>(["All"]);
  const [selectedGenre, setSelectedGenre] = useState<string[]>(["All"]);
  const [selectedStatus, setSelectedStatus] = useState<string[]>(["All"]);
  const [sortBy, setSortBy] = useState("most-popular");
  const [showFilters, setShowFilters] = useState(false);
  const [quickFilter, setQuickFilter] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [maxDuration, setMaxDuration] = useState(180);
  const [maxAge, setMaxAge] = useState(100);
  const [country, setCountry] = useState("");
  const [language, setLanguage] = useState("");

  const [projects, setProjects] = useState<Project[]>([]);
  const [meta, setMeta] = useState<ProjectsMeta>({ page: 1, pageSize: PAGE_SIZE, total: 0, totalPages: 1 });
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [projectsLoading, setProjectsLoading] = useState(true);

  // Admin-managed sponsorship subcategories — fetched once, independent of
  // whatever filters are active on the main list.
  const [sponsorGridProjects, setSponsorGridProjects] = useState<Project[]>([]);
  const [spotlightProjects, setSpotlightProjects] = useState<Project[]>([]);
  const [featuredProjects, setFeaturedProjects] = useState<Project[]>([]);
  const [bannerProject, setBannerProject] = useState<Project | null>(null);
  useEffect(() => {
    const load = (slot: string, apply: (data: Project[]) => void) =>
      fetch(`/api/v1/sponsorship-slots?entityType=project&slot=${slot}`)
        .then((r) => r.json())
        .then((json) => apply(json.data ?? []))
        .catch(() => apply([]));
    load("grid", setSponsorGridProjects);
    load("spotlight", setSpotlightProjects);
    load("featured", setFeaturedProjects);
    load("banner", (data) => setBannerProject(data[0] ?? null));
  }, []);


  // Combined status flags — the multi-pill FilterBar status and the sidebar's
  // single-select quick filters both narrow the same server-side `status` set.
  const effectiveStatuses = useMemo(() => {
    const set = new Set(selectedStatus.filter((s) => s !== "All"));
    if (quickFilter === "verified") set.add("Verified");
    if (quickFilter === "premium") set.add("Premium");
    return Array.from(set);
  }, [selectedStatus, quickFilter]);

  // Server-side query — every filter here is sent as a query param and
  // resolved with an indexed/bounded Prisma query (see /api/v1/projects),
  // so the DB only ever touches `pageSize` rows for the current page,
  // never the whole projects table.
  useEffect(() => {
    const controller = new AbortController();
    const t = setTimeout(() => {
      setFailed(false);
      setProjectsLoading(true);
      const params = new URLSearchParams();
      params.set("page", String(currentPage));
      params.set("pageSize", String(PAGE_SIZE));
      if (searchQuery.trim()) params.set("q", searchQuery.trim());
      if (!selectedProjectType.includes("All")) params.set("type", selectedProjectType.join(","));
      if (!selectedCategory.includes("All")) params.set("category", selectedCategory.join(","));
      if (!selectedGenre.includes("All")) params.set("genre", selectedGenre.join(","));
      if (effectiveStatuses.length) params.set("status", effectiveStatuses.join(","));
      if (country) params.set("country", country);
      if (language) params.set("language", language);
      if (sortBy) params.set("sort", sortBy);
      if (quickFilter === "featured") params.set("sponsored", "true");

      fetch(`/api/v1/projects?${params.toString()}`, { signal: controller.signal })
        .then((r) => {
          if (!r.ok) throw new Error("Catalog unavailable");
          return r.json();
        })
        .then((json) => {
          setProjects(json.data ?? []);
          setMeta(json.meta ?? { page: 1, pageSize: PAGE_SIZE, total: 0, totalPages: 1 });
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          setFailed(true);
          setProjects([]);
          setMeta({ page: 1, pageSize: PAGE_SIZE, total: 0, totalPages: 1 });
        })
        .finally(() => { if (!controller.signal.aborted) setProjectsLoading(false); });
    }, 300);
    return () => { clearTimeout(t); controller.abort(); };
  }, [
    attempt,
    currentPage,
    searchQuery,
    selectedProjectType,
    selectedCategory,
    selectedGenre,
    effectiveStatuses,
    country,
    language,
    sortBy,
    quickFilter,
  ]);

  // Duration/Age are stored as free-text strings on Project (runtime,
  // completionYear), not real numeric/date columns, so they can't be pushed
  // into the server query as a cheap indexed comparison — applied here as a
  // refinement over just the current page instead of the whole table.
  const displayedProjects = useMemo(() => {
    let list = projects;
    const effectiveMaxDuration = quickFilter === "short" ? Math.min(maxDuration, 30) : maxDuration;
    if (effectiveMaxDuration < 180) {
      list = list.filter((f) => {
        const mins = parseInt(f.duration);
        return isNaN(mins) ? true : mins <= effectiveMaxDuration;
      });
    }
    if (maxAge < 100) {
      const currentYear = new Date().getFullYear();
      list = list.filter((f) => {
        const year = parseInt(f.completionYear ?? "");
        return isNaN(year) ? true : currentYear - year <= maxAge;
      });
    }
    return list;
  }, [projects, maxDuration, maxAge, quickFilter]);

  const safePage = meta.page;
  const totalPages = meta.totalPages;

  const goToPage = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const activeFilterCount =
    [selectedProjectType, selectedCategory, selectedGenre, selectedStatus].filter(
      (arr) => arr.length > 0 && !arr.includes("All"),
    ).length +
    (maxDuration < 180 ? 1 : 0) +
    (maxAge < 100 ? 1 : 0) +
    (country ? 1 : 0) +
    (language ? 1 : 0);

  /* Build page number buttons (show max 7 with ellipsis) */
  const pageNumbers = (() => {
    const pages: (number | "…")[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (safePage > 3) pages.push("…");
      const start = Math.max(2, safePage - 1);
      const end = Math.min(totalPages - 1, safePage + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (safePage < totalPages - 2) pages.push("…");
      pages.push(totalPages);
    }
    return pages;
  })();

  if (user?.role === "creator") {
    return null;
  }

  return (
    <>
      <Navbar />

      {/* ── Hero (Centered Frosted Glass Banner) ── */}
      <section className="catalog-intro pt-28 pb-8 relative overflow-hidden">
        <div
          className="orb w-125 h-125 bg-red top-10 -right-37.5"
          style={{ opacity: 0.08 }}
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="glass rounded-3xl px-5 py-8 sm:px-10 sm:py-10 border border-violet-400/20 text-center relative overflow-hidden shadow-2xl">
            <div className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-[520px] h-40 rounded-full bg-violet-500/18 blur-3xl" />
            <div className="relative z-10">
              <h1 className="font-serif text-4xl md:text-5xl lg:text-5xl font-bold text-slate-900 dark:text-white leading-tight">
                {t.hero.titlePrefix}<span className="text-gradient">{t.hero.titleHighlight}</span>
              </h1>
              <p className="text-slate-500 dark:text-slate-300 mt-2.5 text-sm sm:text-base max-w-3xl mx-auto leading-relaxed">
                {t.hero.subtitle}
              </p>

              {/* Search */}
              <div className="catalog-search mt-6 max-w-2xl mx-auto relative">
                <svg
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.35-4.35" />
                </svg>
                <input
                  type="search"
                  aria-label={t.hero.searchPlaceholder}
                  placeholder={t.hero.searchPlaceholder}
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-12 pr-5 py-3.5 rounded-2xl text-sm glass focus:outline-none focus:ring-2 focus:ring-violet-500/40 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 shadow-sm"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="catalog pb-16 min-h-screen relative">
        <div
          className="orb w-100 h-100 bg-primary-light -left-25 top-[50%]"
          style={{ opacity: 0.03 }}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Sponsor Grid logo strip – admin-managed, only on page 1 */}
          {safePage === 1 && (
            <>
              <SponsoredGrid projects={sponsorGridProjects} />

              {/* Mobile Quick Filters Swiper */}
              <div className="lg:hidden mt-6 -mx-4 px-4 overflow-x-auto snap-x flex gap-3 no-scrollbar pb-2">
                {QUICK_FILTERS.map((f) => {
                  const isActive = quickFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      onClick={() => {
                        setQuickFilter(isActive ? null : f.id);
                        setCurrentPage(1);
                      }}
                      className={`shrink-0 snap-center flex items-center gap-2 px-4 py-2.5 border rounded-full shadow-sm transition-colors ${isActive
                        ? "bg-red text-white border-red"
                        : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-red/40 text-slate-700 dark:text-slate-300"
                        }`}
                    >
                      <div
                        className={`flex items-center justify-center w-5 h-5 ${isActive ? "text-white" : ""}`}
                      >
                        {f.icon}
                      </div>
                      <span
                        className={`text-sm font-semibold whitespace-nowrap ${isActive ? "text-white" : ""}`}
                      >
                        {t.advancedFilterSidebar.quickFilterTitles[f.id as keyof typeof t.advancedFilterSidebar.quickFilterTitles]}
                      </span>
                    </button>
                  );
                })}
              </div>

            </>
          )}

          {/* Section Header */}
          <div className="mb-6 mt-10">
            {/* <div className="section-label mb-3">Browse Projects</div> */}
            {/* <h2 className="font-serif text-2xl md:text-3xl font-bold text-slate-900 dark:text-white leading-tight"> */}
            {/* Discover <span className="text-gradient">Projects</span> & Creators */}
            {/* </h2> */}
            <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm max-w-lg"></p>
          </div>

          {/* Filters */}
          <FilterBar
            showFilters={showFilters}
            setShowFilters={setShowFilters}
            selectedProjectType={selectedProjectType}
            setSelectedProjectType={(v) => {
              setSelectedProjectType(v);
              setCurrentPage(1);
            }}
            selectedCategory={selectedCategory}
            setSelectedCategory={(v) => {
              setSelectedCategory(v);
              setCurrentPage(1);
            }}
            selectedGenre={selectedGenre}
            setSelectedGenre={(v) => {
              setSelectedGenre(v);
              setCurrentPage(1);
            }}
            selectedStatus={selectedStatus}
            setSelectedStatus={(v) => {
              setSelectedStatus(v);
              setCurrentPage(1);
            }}
            sortBy={sortBy}
            setSortBy={(v) => {
              setSortBy(v);
              setCurrentPage(1);
            }}
            activeFilterCount={activeFilterCount}
            resultCount={meta.total}
            mobileExtra={
              <AdvancedFilterSidebar
                hideImages={true}
                hideFeatured={true}
                activeQuickFilter={quickFilter}
                onQuickFilterChange={(id) => {
                  setQuickFilter(quickFilter === id ? null : id);
                  setCurrentPage(1);
                }}
                maxDuration={maxDuration}
                setMaxDuration={(val) => {
                  setMaxDuration(val);
                  setCurrentPage(1);
                }}
                maxAge={maxAge}
                setMaxAge={(val) => { setMaxAge(val); setCurrentPage(1); }}
                country={country}
                setCountry={(val) => { setCountry(val); setCurrentPage(1); }}
                language={language}
                setLanguage={(val) => { setLanguage(val); setCurrentPage(1); }}
                projectType={selectedProjectType[0] ?? "All"}
                setProjectType={(val) => { setSelectedProjectType([val]); setCurrentPage(1); }}
              />
            }
          />

          {/* Festival List & Sidebar */}
          <div className="flex flex-col lg:flex-row gap-6 mt-6">
            {/* Sidebar */}
            <div className="hidden lg:block w-80 shrink-0">
              <AdvancedFilterSidebar
                spotlightProject={spotlightProjects[0] ?? null}
                featuredProjects={featuredProjects}
                activeQuickFilter={quickFilter}
                onQuickFilterChange={(id) => {
                  setQuickFilter(quickFilter === id ? null : id);
                  setCurrentPage(1);
                }}
                maxDuration={maxDuration}
                setMaxDuration={(val) => {
                  setMaxDuration(val);
                  setCurrentPage(1);
                }}
                maxAge={maxAge}
                setMaxAge={(val) => { setMaxAge(val); setCurrentPage(1); }}
                country={country}
                setCountry={(val) => { setCountry(val); setCurrentPage(1); }}
                language={language}
                setLanguage={(val) => { setLanguage(val); setCurrentPage(1); }}
                projectType={selectedProjectType[0] ?? "All"}
                setProjectType={(val) => { setSelectedProjectType([val]); setCurrentPage(1); }}
              />
            </div>

            {/* Main Content */}
            <div className="flex-1 min-w-0">
              {failed ? <CatalogError retry={() => { setFailed(false); retry(n => n + 1); }} /> : projectsLoading ? (
                <ListingSkeleton poster label={t.page.loadingProjects} />
              ) : displayedProjects.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {displayedProjects.map((project, idx) => (
                    <Fragment key={project.id}>
                      <ProjectCard project={project} />
                      {idx === 2 && bannerProject && (
                        <div className="col-span-full">
                          <PromoCard project={bannerProject} />
                        </div>
                      )}
                    </Fragment>
                  ))}
                </div>
              ) : (
                <div className="text-center py-20">
                  <SearchX className="mx-auto text-accent mb-4" size={42} />
                  <h3 className="text-xl font-bold text-slate-700 dark:text-slate-300 mb-2">
                    {t.page.noneFoundTitle}
                  </h3>
                  <p className="text-slate-500 text-sm">
                    {t.page.tryAdjusting}
                  </p>
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedProjectType(["All"]);
                      setSelectedCategory(["All"]);
                      setSelectedGenre(["All"]);
                      setSelectedStatus(["All"]);
                      setQuickFilter(null);
                      setMaxDuration(180);
                      setMaxAge(100);
                      setCountry("");
                      setLanguage("");
                      setCurrentPage(1);
                    }}
                    className="btn-ghost px-6 py-2.5 mt-4 text-sm"
                  >
                    {t.page.clearAllFilters}
                  </button>
                </div>
              )}

              {/* ── Pagination ── */}
              {totalPages > 1 && (
                <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <span className="text-xs text-slate-400 font-medium">
                    {t.page.showing
                      .replace("{from}", String((safePage - 1) * meta.pageSize + 1))
                      .replace("{to}", String(Math.min(safePage * meta.pageSize, meta.total)))
                      .replace("{total}", String(meta.total))}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {/* Prev */}
                    <button
                      onClick={() => goToPage(safePage - 1)}
                      disabled={safePage === 1}
                      className={`w-9 h-9 rounded-full flex items-center justify-center border text-sm font-semibold transition-all duration-200 ${safePage === 1
                        ? "border-slate-200 dark:border-slate-800 text-slate-300 dark:text-slate-700 cursor-not-allowed"
                        : "border-red/40 text-red hover:bg-red hover:text-white hover:border-red"
                        }`}
                      aria-label={t.page.prevPage}
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        viewBox="0 0 24 24"
                      >
                        <path d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>

                    {/* Page numbers */}
                    {pageNumbers.map((p, i) =>
                      p === "…" ? (
                        <span
                          key={`ellipsis-${i}`}
                          className="w-9 h-9 flex items-center justify-center text-slate-400 text-sm"
                        >
                          …
                        </span>
                      ) : (
                        <button
                          key={p}
                          onClick={() => goToPage(p)}
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-200 border ${safePage === p
                            ? "bg-red text-white border-red shadow-md shadow-red/20"
                            : "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-red/40 hover:text-red"
                            }`}
                        >
                          {p}
                        </button>
                      ),
                    )}

                    {/* Next */}
                    <button
                      onClick={() => goToPage(safePage + 1)}
                      disabled={safePage === totalPages}
                      className={`w-9 h-9 rounded-full flex items-center justify-center border text-sm font-semibold transition-all duration-200 ${safePage === totalPages
                        ? "border-slate-200 dark:border-slate-800 text-slate-300 dark:text-slate-700 cursor-not-allowed"
                        : "border-red/40 text-red hover:bg-red hover:text-white hover:border-red"
                        }`}
                      aria-label={t.page.nextPage}
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        viewBox="0 0 24 24"
                      >
                        <path d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
