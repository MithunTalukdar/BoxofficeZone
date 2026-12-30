"use client";

import { useState, useMemo, useEffect, Fragment } from "react";
import { preload } from "react-dom";
import { sharedGet } from "@/lib/sharedGet";
import { ListingSkeleton } from "@/components/Skeletons";
import { useSearchParams } from "next/navigation";
import { initialCriteria, matchesCriteria, region, type Criteria } from "@/lib/catalog-filters";
import { festivalFilters } from "@/lib/filters";
import { SearchX } from "lucide-react";
import CatalogError from "@/components/CatalogError";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { type Festival } from "@/lib/data";
import FestivalCard from "./FestivalCard";
import PromoCard from "./PromoCard";
import SponsoredGrid from "./SponsoredGrid";
import FilterBar from "./FilterBar";
import AdvancedFilterSidebar, { QUICK_FILTERS } from "./AdvancedFilterSidebar";
import DealsPopup from "./DealsPopup";
import { useUser } from "@/context/UserContext";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries, formatDict } from "@/lib/i18n/pages/festivalsListing";

const ITEMS_PER_PAGE = 25;

export default function FestivalsPageClient() {
  preload("/api/v1/festivals", { as: "fetch", crossOrigin: "anonymous" });
  const { user } = useUser();
  const t = usePageDict(pageDictionaries);
  const searchParams = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get("q")?.trim() ?? "");
  const [selectedEventType, setSelectedEventType] = useState<string[]>(() => {
    const et = searchParams.get("eventType");
    return et ? [et] : ["All"];
  });
  const [onlineOnly, setOnlineOnly] = useState(() => searchParams.get("online") === "true");
  const [selectedCategory, setSelectedCategory] = useState<string[]>(["All"]);
  const [selectedGenre, setSelectedGenre] = useState<string[]>(["All"]);
  const [selectedStatus, setSelectedStatus] = useState<string[]>(["All"]);
  const [sortBy, setSortBy] = useState("most-popular");
  const [showFilters, setShowFilters] = useState(false);
  const [quickFilter, setQuickFilter] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [showDealsModal, setShowDealsModal] = useState(false);

  const [allFestivals, setAllFestivals] = useState<Festival[]>([]);
  const [criteria, setCriteria] = useState(initialCriteria);
  const countries = useMemo(() => [...new Set(allFestivals.map(region).filter(Boolean))].sort(), [allFestivals]);
  const update = (patch: Partial<Criteria>) => {
    setCriteria(prev => ({ ...prev, ...patch }));
    setCurrentPage(1);
  };
  const clearExtra = () => {
    setCriteria(initialCriteria);
    setQuickFilter(null);
    setSearchQuery("");
    setCurrentPage(1);
    setOnlineOnly(false);
  };
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [loadingFestivals, setLoadingFestivals] = useState(true);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const controller = new AbortController();
    sharedGet("/api/v1/festivals")
      .then(res => {
        if (!res.ok) throw new Error("Catalog unavailable");
        return res.json();
      })
      .then(json => { if (!controller.signal.aborted) setAllFestivals(json.data ?? []); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setLoadingFestivals(false); });
    return () => controller.abort();
  }, [attempt]);

  // Submission deal coupons — drive the "Best Deals" banner/button visibility and the dynamic top discount %
  const dealFestivals = allFestivals.filter(
    (f) => f.creatorCouponCode && f.creatorCouponDiscount,
  );
  const maxDealDiscount = dealFestivals.reduce(
    (max, f) => Math.max(max, f.creatorCouponDiscount ?? 0),
    0,
  );
  const hasDeals = dealFestivals.length > 0;

  // Admin-managed sponsorship subcategories — fetched once, independent of
  // whatever filters are active on the main list.
  const [sponsorGridFestivals, setSponsorGridFestivals] = useState<Festival[]>([]);
  const [spotlightFestivals, setSpotlightFestivals] = useState<Festival[]>([]);
  const [featuredFestivals, setFeaturedFestivals] = useState<Festival[]>([]);
  const [bannerFestival, setBannerFestival] = useState<Festival | null>(null);
  useEffect(() => {
    const load = (slot: string, apply: (data: Festival[]) => void) =>
      fetch(`/api/v1/sponsorship-slots?entityType=festival&slot=${slot}`)
        .then((r) => r.json())
        .then((json) => apply(json.data ?? []))
        .catch(() => apply([]));
    load("grid", setSponsorGridFestivals);
    load("spotlight", setSpotlightFestivals);
    load("featured", setFeaturedFestivals);
    load("banner", (data) => setBannerFestival(data[0] ?? null));
  }, []);

  const [wishlistOwner, setWishlistOwner] = useState(user?.id);
  if (wishlistOwner !== user?.id) {
    setWishlistOwner(user?.id);
    setFavoriteIds(new Set());
  }
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    fetch("/api/v1/wishlist", { signal: controller.signal })
      .then((r) => r.json())
      .then((json) => {
        if (controller.signal.aborted) return;
        const ids = (json.data?.favorites ?? []).map((f: Festival) => String(f.id));
        setFavoriteIds(new Set(ids));
      })
      .catch(() => {});
    return () => controller.abort();
  }, [user]);

  const toggleFavorite = (festivalId: string, fav: boolean) => {
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (fav) next.add(festivalId);
      else next.delete(festivalId);
      return next;
    });
    if (fav) {
      fetch("/api/v1/wishlist/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ festivalId }),
      })
        .then(() => window.dispatchEvent(new Event("wishlistUpdated")))
        .catch(() => {});
    } else {
      fetch(`/api/v1/wishlist/favorites/${festivalId}`, { method: "DELETE" })
        .then(() => window.dispatchEvent(new Event("wishlistUpdated")))
        .catch(() => {});
    }
  };

  const filtered = useMemo(() => {
    let list = allFestivals.filter(fest => matchesCriteria(fest, criteria));

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          f.location.toLowerCase().includes(q) ||
          f.tags.some((t) => t.toLowerCase().includes(q)),
      );
    }

    if (selectedEventType.length > 0 && !selectedEventType.includes("All")) {
      list = list.filter((f) =>
        selectedEventType.some((selectedET) =>
          f.eventTypes.some((et) =>
            et.toLowerCase().includes(selectedET.toLowerCase()),
          ),
        ),
      );
    }

    if (onlineOnly) {
      list = list.filter((f) => f.isOnline);
    }

    if (selectedCategory.length > 0 && !selectedCategory.includes("All")) {
      list = list.filter((f) =>
        selectedCategory.some(
          (selectedCat) =>
            f.category.toLowerCase().includes(selectedCat.toLowerCase()) ||
            f.tags.some((t) =>
              t.toLowerCase().includes(selectedCat.toLowerCase()),
            ),
        ),
      );
    }

    if (selectedGenre.length > 0 && !selectedGenre.includes("All")) {
      list = list.filter((f) =>
        selectedGenre.some((selectedG) =>
          f.tags.some((t) => t.toLowerCase().includes(selectedG.toLowerCase())),
        ),
      );
    }
    //set filters here
    if (selectedStatus.length > 0 && !selectedStatus.includes("All")) {
      list = list.filter((f) => {
        return selectedStatus.every((status) => {
          if (status === "Open") return f.badge === "OPEN";
          if (status === "New") return f.badge === "NEW";
          if (status === "Upcoming") return f.badge === "SOON";
          if (status === "Verified") return f.isVerified === true;
          if (status === "Tickets") return f.hasTickets === true;
          if (status === "Pro") return f.membership === "Pro";
          if (status === "Premium") return f.membership === "Premium";
          return true;
        });
      });
    }

    switch (sortBy) {
      case "deadline-next":
        list.sort(
          (a, b) =>
            new Date(a.nextDeadline).getTime() -
            new Date(b.nextDeadline).getTime(),
        );
        break;
      case "years-running":
        list.sort((a, b) => b.yearsRunning - a.yearsRunning);
        break;
      case "recently-added":
        // The API already returns festivals newest-first (createdAt desc),
        // so no further sort is needed here.
        break;
      case "most-popular":
      default:
        list.sort(
          (a, b) =>
            (b.isSponsored ? 1 : 0) - (a.isSponsored ? 1 : 0) ||
            b.yearsRunning - a.yearsRunning,
        );
        break;
    }

    if (quickFilter) {
      if (quickFilter === "pro")
        list = list.filter((f) => f.membership === "Pro");
      else if (quickFilter === "premium")
        list = list.filter((f) => f.membership === "Premium");
      else if (quickFilter === "academy")
        list = list.filter((f) => f.accrredited);
      else if (quickFilter === "trending")
        list = list.filter((f) => f.badge === "NEW" || f.badge === "OPEN");
      else if (quickFilter === "deals") list = list.filter((f) => f.creatorCouponCode && f.creatorCouponDiscount);
    }

    return list;
  }, [
    allFestivals,
    criteria,
    searchQuery,
    selectedEventType,
    onlineOnly,
    selectedCategory,
    selectedGenre,
    selectedStatus,
    sortBy,
    quickFilter,
  ]);

  /* Reset to page 1 when filters change */
  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedList = filtered.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE,
  );

  const goToPage = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const activeEventTypeCount = selectedEventType.filter(
    (v) => v !== "All",
  ).length;
  const activeCategoryCount = selectedCategory.filter(
    (v) => v !== "All",
  ).length;
  const activeGenreCount = selectedGenre.filter((v) => v !== "All").length;
  const activeStatusCount = selectedStatus.filter((v) => v !== "All").length;

  const activeFilterCount =
    Object.entries(criteria).filter(([key, value]) => initialCriteria[key as keyof Criteria] !== value).length +
    Number(!!quickFilter) + Number(!!searchQuery.trim()) + Number(onlineOnly) +
    activeEventTypeCount +
    activeCategoryCount +
    activeGenreCount +
    activeStatusCount;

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

  return (
    <>
      <Navbar />
      <DealsPopup
        allFestivals={allFestivals}
        showDealsModal={showDealsModal}
        setShowDealsModal={setShowDealsModal}
      />

      {/* ── Hero (Centered Frosted Glass Banner + Category Pill Tabs) ── */}
      <section className="catalog-intro pt-28 pb-8 relative overflow-hidden">
        <div
          className="orb w-125 h-125 bg-red top-10 -right-37.5"
          style={{ opacity: 0.08 }}
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="cinema-card-holo glass rounded-[26px] px-5 py-7 sm:px-9 sm:py-9 border border-slate-200/80 dark:border-violet-400/25 text-center relative overflow-hidden shadow-[0_24px_64px_-22px_rgba(124,58,237,0.35)]">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-violet-500/80 via-50% to-transparent" />
            <div className="pointer-events-none absolute -top-20 left-1/4 w-[460px] h-40 rounded-full bg-violet-500/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 right-1/4 w-[380px] h-36 rounded-full bg-cyan-400/12 blur-3xl" />
            <div className="relative z-10">
              <h1 className="font-serif text-4xl md:text-5xl lg:text-5xl font-bold text-slate-900 dark:text-white leading-tight">
                {t.hero.titlePrefix}{" "}
                <span className="relative inline-block">
                  <span className="text-gradient">{t.hero.titleHighlight}</span>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none block h-[2px] w-full mt-0.5 rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 shadow-[0_0_12px_rgba(192,132,252,0.65)]"
                  />
                </span>
              </h1>
              <p className="text-slate-600 dark:text-slate-300/90 mt-2.5 text-sm sm:text-[15px] max-w-3xl mx-auto leading-relaxed">
                {t.hero.subtitle}
              </p>

              {/* No Sign-Up Required Alert */}
              <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 shadow-[0_6px_18px_rgba(16,185,129,0.12)] backdrop-blur-md transition-all hover:bg-emerald-500/18">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse shrink-0" aria-hidden="true" />
                <span>{t.hero.noSignupBadge}</span>
              </div>

              {/* Search */}
              <div className="catalog-search mt-6 max-w-2xl mx-auto relative">
                <svg
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-violet-500 dark:text-violet-300"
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
                  className="w-full pl-12 pr-5 py-3.5 rounded-2xl text-sm border border-slate-200/80 dark:border-white/15 bg-white/80 dark:bg-slate-950/60 backdrop-blur-md focus:outline-none focus:border-violet-400/70 focus:ring-2 focus:ring-violet-500/35 focus:shadow-[0_0_24px_rgba(124,58,237,0.22)] text-slate-800 dark:text-slate-100 placeholder:text-slate-400 shadow-sm transition-all"
                />
              </div>

              {/* Single-Row Event-Type Category Pill Tabs */}
              <div className="mt-6 flex items-center justify-center gap-1.5 flex-wrap">
                {festivalFilters.EVENT_TYPES.map((type) => {
                  const isActive =
                    type === "All"
                      ? selectedEventType.includes("All") || selectedEventType.length === 0
                      : selectedEventType.includes(type);
                  const label =
                    t.filterOptions.eventTypes[type as keyof typeof t.filterOptions.eventTypes] ?? type;
                  return (
                    <button
                      key={type}
                      aria-pressed={isActive}
                      type="button"
                      onClick={() => {
                        setSelectedEventType([type]);
                        setCurrentPage(1);
                      }}
                      className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                        isActive
                          ? "bg-linear-to-r from-[#6d28d9] via-[#7c3aed] to-[#db2777] text-white shadow-[0_6px_18px_rgba(124,58,237,0.4)]"
                          : "bg-slate-100/80 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/12 hover:border-violet-400/50"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Slim Neon-Streak Deals Banner right below header */}
          {hasDeals && (
            <div className="mt-4 glass-red rounded-2xl px-5 py-3 border border-violet-400/30 flex flex-wrap items-center justify-between gap-3 relative overflow-hidden">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-fuchsia-400/80 to-transparent" />
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-violet-100 uppercase tracking-wider">
                <svg
                  className="w-4 h-4 text-amber-500 animate-pulse shrink-0"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>{t.hero.limitedTimeLabel}</span>
              </div>
              <button
                onClick={() => setShowDealsModal(true)}
                className="btn-red inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-black cursor-pointer"
              >
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                  <circle cx="7" cy="7" r="1.5" fill="white" />
                </svg>
                <span>{formatDict(t.hero.dealsButton, { value: maxDealDiscount })}</span>
              </button>
            </div>
          )}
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
              <SponsoredGrid festivals={sponsorGridFestivals} />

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
                        {t.quickFilters[f.id as keyof typeof t.quickFilters]}
                      </span>
                    </button>
                  );
                })}
              </div>

            </>
          )}

          {/* Section Header */}
          <div className="mb-6 mt-10">
            {/* <div className="section-label mb-3">Browse Festivals</div> */}
            {/* <h2 className="font-serif text-2xl md:text-3xl font-bold text-slate-900 dark:text-white leading-tight"> */}
            {/* Discover <span className="text-gradient">Festivals</span> & Contests */}
            {/* </h2> */}
            <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm max-w-lg"></p>
          </div>

          {/* Filters */}
          <FilterBar
            showFilters={showFilters}
            setShowFilters={setShowFilters}
            selectedEventType={selectedEventType}
            setSelectedEventType={(v) => {
              setSelectedEventType(v);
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
            clearExtra={clearExtra}
            resultCount={filtered.length}
            mobileExtra={
              <AdvancedFilterSidebar
                criteria={criteria} countries={countries} update={update}
                hideImages={true}
                hideFeatured={true}
                activeQuickFilter={quickFilter}
                onQuickFilterChange={(id) => {
                  setQuickFilter(quickFilter === id ? null : id);
                  setCurrentPage(1);
                }}
              />
            }
          />

          {/* Festival List & Sidebar */}
          <div className="flex flex-col lg:flex-row gap-6 mt-6">
            {/* Sidebar */}
            <div className="hidden lg:block w-80 shrink-0">
              <AdvancedFilterSidebar
                criteria={criteria} countries={countries} update={update}
                activeQuickFilter={quickFilter}
                spotlightFestival={spotlightFestivals[0] ?? null}
                featuredFestivals={featuredFestivals}
                onQuickFilterChange={(id) => {
                  setQuickFilter(quickFilter === id ? null : id);
                  setCurrentPage(1);
                }}
              />
            </div>

            {/* Main Content */}
            <div className="flex-1 min-w-0">
              {failed ? <CatalogError retry={() => { setFailed(false); setLoadingFestivals(true); retry(n => n + 1); }} /> : loadingFestivals ? (
                <ListingSkeleton label={t.results.loading} />
              ) : paginatedList.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {paginatedList.map((fest, idx) => (
                    <Fragment key={fest.id}>
                      <FestivalCard
                        fest={fest}
                        {...(user
                          ? {
                              isFavorite: favoriteIds.has(String(fest.id)),
                              onFavToggle: (fav: boolean) => toggleFavorite(String(fest.id), fav),
                            }
                          : {})}
                      />
                      {idx === 2 && bannerFestival && (
                        <div className="col-span-full">
                          <PromoCard festival={bannerFestival} />
                        </div>
                      )}
                    </Fragment>
                  ))}
                </div>
              ) : (
                <div className="text-center py-20">
                  <SearchX className="mx-auto text-accent mb-4" size={42} />
                  <h3 className="text-xl font-bold text-slate-700 dark:text-slate-300 mb-2">
                    {t.results.noneFoundTitle}
                  </h3>
                  <p className="text-slate-500 text-sm">
                    {t.results.noneFoundSubtitle}
                  </p>
                  <button
                    onClick={() => {
                      clearExtra();
                      setSelectedEventType(["All"]);
                      setSelectedCategory(["All"]);
                      setSelectedGenre(["All"]);
                      setSelectedStatus(["All"]);
                    }}
                    className="btn-ghost px-6 py-2.5 mt-4 text-sm"
                  >
                    {t.results.clearAllFilters}
                  </button>
                </div>
              )}

              {/* ── Pagination ── */}
              {totalPages > 1 && (
                <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <span className="text-xs text-slate-400 font-medium">
                    {t.results.showingPrefix} {(safePage - 1) * ITEMS_PER_PAGE + 1}–
                    {Math.min(safePage * ITEMS_PER_PAGE, filtered.length)} {t.results.ofSeparator}{" "}
                    {filtered.length} {t.results.festivals}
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
                      aria-label={t.results.previousPage}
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
                      aria-label={t.results.nextPage}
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
        {/* ── FLOATING BEST DEALS ACTION BUTTON ── */}
        {!showDealsModal && hasDeals && (
          <button
            onClick={() => setShowDealsModal(true)}
            className="fixed bottom-24 right-6 z-40 hidden lg:flex items-center gap-2 px-4 py-3 rounded-full bg-linear-to-r from-amber-500 to-amber-600 text-slate-950 font-extrabold text-sm shadow-2xl hover:scale-105 active:scale-95 transition-all duration-300 group cursor-pointer border border-amber-400/30"
            aria-label={t.floatingDeals.aria}
          >
            {/* Pulsing gift/tag icon */}
            <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-slate-950/20 opacity-75"></span>
              <svg
                className="w-4 h-4 text-slate-950"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                viewBox="0 0 24 24"
              >
                <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                <circle cx="7" cy="7" r="1.5" fill="currentColor" />
              </svg>
            </span>
            <span>{t.floatingDeals.label}</span>
            <span className="bg-slate-950 text-amber-500 text-[10px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider group-hover:bg-red group-hover:text-white transition-colors">
              {formatDict(t.floatingDeals.badge, { value: maxDealDiscount })}
            </span>
          </button>
        )}
      </main>
      <Footer />
    </>
  );
}
