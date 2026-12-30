"use client";

import Artwork from "@/components/Artwork";

import { useState, useMemo, Fragment, useEffect } from "react";
import { preload } from "react-dom";
import { sharedGet } from "@/lib/sharedGet";
import { ListingSkeleton, PanelSkeleton } from "@/components/Skeletons";
import { initialCriteria, matchesCriteria, region, type Criteria } from "@/lib/catalog-filters";
import { buyAndSellFilters } from "@/lib/filters";
import { SearchX } from "lucide-react";
import CatalogError from "@/components/CatalogError";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import type { Festival } from "@/lib/data";
import FestivalCard from "./BuyandSellCard";
import PromoCard from "./PromoCard";
import FilterBar from "./FilterBar";
import AdvancedFilterSidebar, { QUICK_FILTERS } from "./AdvancedFilterSidebar";
import { FeaturedFestivalCard } from "../../festivals/components/AdvancedFilterSidebar";
import { FestivalCard as ShowcaseCard } from "@/components/FestivalsShowcase";
import DealsPopup from "./DealsPopup";
import { openAuthModal } from "@/lib/auth-modal-events";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries, formatDict } from "@/lib/i18n/pages/buyAndSell";

const ITEMS_PER_PAGE = 25;

function ImageCarousel() {
  const t = usePageDict(pageDictionaries);
  const [images, setImages] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Admin-managed via Content & Site → Buy & Sell Carousel — falls back to
  // the platform's default stock photos server-side until an admin uploads
  // their own (see getBuyAndSellCarouselImages).
  useEffect(() => {
    fetch("/api/v1/home/buy-and-sell-carousel")
      .then((r) => r.json())
      .then((json) => setImages(json.data ?? []))
      .catch(() => setImages([]));
  }, []);

  useEffect(() => {
    if (images.length < 2 || paused) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = setInterval(() => {
      if (motion.matches || document.hidden) return;
      setCurrentIndex((prev) => (prev + 1) % images.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [images.length, paused]);

  if (images.length === 0) return null;

  return (
    <div className="ticket-carousel relative w-full h-full min-h-65 overflow-hidden group" onFocus={() => setPaused(true)}>
      {images.map((img, index) => (
        <div
          key={img}
          className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
            index === currentIndex ? "opacity-100" : "opacity-0"
          }`}
        >
          <Artwork
            src={img}
            fallback="/stage.webp"
            alt={formatDict(t.carousel.slideAlt, { n: index + 1 })}
            className="w-full h-full object-cover transform scale-105 group-hover:scale-100 transition-transform duration-4000"
          />
          <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/20 to-transparent" />
        </div>
      ))}

      {images.length > 1 && <button className="absolute top-4 right-4 z-10 rounded-full bg-black/70 text-white px-4 py-2 text-xs motion-reduce:hidden" onMouseDown={e => e.preventDefault()} onClick={() => setPaused(!paused)}>{paused ? "Play" : "Pause"}</button>}
      {/* Navigation Dots */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
        {images.map((_, index) => (
          <button
            key={index}
            aria-label={formatDict(t.carousel.slideAlt, { n: index + 1 })}
            aria-current={index === currentIndex}
            onClick={(e) => {
              e.stopPropagation();
              setCurrentIndex(index);
            }}
            className={`w-2 h-2 rounded-full transition-all duration-300 ${
              index === currentIndex
                ? "bg-white w-6"
                : "bg-white/50 hover:bg-white/80"
            }`}
          />
        ))}
      </div>

      {/* Prev/Next buttons */}
      <button aria-label="Previous slide"
        onClick={(e) => {
          e.stopPropagation();
          setCurrentIndex(
            (prev) =>
              (prev - 1 + images.length) % images.length,
          );
        }}
        className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10"
      >
        <svg
          className="w-4 h-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 19l-7-7 7-7"
          />
        </svg>
      </button>
      <button aria-label="Next slide"
        onClick={(e) => {
          e.stopPropagation();
          setCurrentIndex((prev) => (prev + 1) % images.length);
        }}
        className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10"
      >
        <svg
          className="w-4 h-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </button>
    </div>
  );
}

export default function FestivalsPageClient({ prices }: { prices: Record<string, number> }) {
  preload("/api/v1/festivals", { as: "fetch", crossOrigin: "anonymous" });
  const t = usePageDict(pageDictionaries);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEventType, setSelectedEventType] = useState<string[]>(["All"]);
  const [selectedCategory, setSelectedCategory] = useState<string[]>(["All"]);
  const [selectedGenre, setSelectedGenre] = useState<string[]>(["All"]);
  const [selectedStatus, setSelectedStatus] = useState<string[]>(["All"]);
  const [sortBy, setSortBy] = useState("most-popular");
  const [showFilters, setShowFilters] = useState(false);
  const [quickFilter, setQuickFilter] = useState<string | null>(null);
  const [entryFeeMax, setEntryFeeMax] = useState(100);
  const [yearsRunningMax, setYearsRunningMax] = useState(20);
  const [selectedLanguage, setSelectedLanguage] =
    useState<string>("All Languages");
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
    setEntryFeeMax(100);
    setYearsRunningMax(20);
    setSelectedLanguage("All Languages");
  };
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  const [loadingFestivals, setLoadingFestivals] = useState(true);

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

  // Admin-managed sponsorship subcategories — the same Spotlight/Featured
  // Festival slots the Festivals page reads (see FestivalsPageClient.tsx),
  // so this page's cards stay in sync with whatever the admin actually
  // curated there instead of picking an arbitrary first item.
  const [spotlightFestivals, setSpotlightFestivals] = useState<Festival[]>([]);
  const [featuredFestivals, setFeaturedFestivals] = useState<Festival[]>([]);
  useEffect(() => {
    fetch("/api/v1/sponsorship-slots?entityType=festival&slot=spotlight")
      .then((r) => r.json())
      .then((json) => setSpotlightFestivals(json.data ?? []))
      .catch(() => setSpotlightFestivals([]));
    fetch("/api/v1/sponsorship-slots?entityType=festival&slot=featured")
      .then((r) => r.json())
      .then((json) => setFeaturedFestivals(json.data ?? []))
      .catch(() => setFeaturedFestivals([]));
  }, []);

  // Ticket deal coupons — drive the "Best Deals" banner/button visibility and the dynamic top discount %
  const dealFestivals = allFestivals.filter(
    (f) => f.buyerCouponCode && f.buyerCouponDiscount,
  );
  const maxDealDiscount = dealFestivals.reduce(
    (max, f) => Math.max(max, f.buyerCouponDiscount ?? 0),
    0,
  );
  const hasDeals = dealFestivals.length > 0;

  const currencies = useMemo(() => [...new Set(allFestivals.filter(f => prices[f.id] != null).map(f => f.currency ?? "USD"))], [allFestivals, prices]);
  const [currencyChoice, setCurrencyChoice] = useState("");
  const priceCurrency = currencyChoice || currencies[0];
  const filtered = useMemo(() => {
    let list = allFestivals.filter(fest => matchesCriteria(fest, criteria));

    list = list.filter((f) => f.hasTickets);
    if (selectedLanguage !== "All Languages") {
      list = list.filter((f) => f.language === selectedLanguage);
    }
    if (entryFeeMax < 100) {
      list = list.filter((f) => (f.currency ?? "USD") === priceCurrency && prices[f.id] <= entryFeeMax);
    }
    if (yearsRunningMax < 20) {
      list = list.filter((f) => f.yearsRunning <= yearsRunningMax);
    }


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
      else if (quickFilter === "deals") list = list.filter((f) => f.buyerCouponCode && f.buyerCouponDiscount);
    }

    return list;
  }, [
    allFestivals,
    criteria,
    searchQuery,
    selectedEventType,
    selectedCategory,
    selectedGenre,
    selectedStatus,
    sortBy,
    quickFilter,
    entryFeeMax,
    yearsRunningMax,
    prices,
    priceCurrency,
    selectedLanguage,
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

  const activeLanguageCount = selectedLanguage !== "All Languages" ? 1 : 0;

  const activeFilterCount =
    Object.entries(criteria).filter(([key, value]) => initialCriteria[key as keyof Criteria] !== value).length +
    Number(!!quickFilter) + Number(!!searchQuery.trim()) + Number(entryFeeMax < 100) + Number(yearsRunningMax < 20) +
    activeEventTypeCount +
    activeCategoryCount +
    activeGenreCount +
    activeStatusCount +
    activeLanguageCount;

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
      <section className="catalog-intro pt-28 pb-5 relative overflow-hidden">
        <div
          className="orb w-125 h-125 bg-red top-10 -right-37.5"
          style={{ opacity: 0.08 }}
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="glass rounded-3xl px-5 py-8 sm:px-10 sm:py-10 border border-violet-400/20 text-center relative overflow-hidden shadow-2xl">
            <div className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-[520px] h-40 rounded-full bg-violet-500/18 blur-3xl" />
            <div className="relative z-10">
              <h1 className="font-serif text-3xl md:text-5xl lg:text-5xl font-bold text-slate-900 dark:text-white leading-tight">
                {t.hero.titlePrefix}
                <span className="text-gradient">{t.hero.titleHighlight}</span>
              </h1>
              <p className="text-slate-500 dark:text-slate-300 mt-2.5 text-sm sm:text-base max-w-3xl mx-auto leading-relaxed">
                {t.hero.subtitle}
              </p>

              {/* No Sign-Up Required Alert */}
              <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 shadow-xs transition-all hover:bg-emerald-500/15">
                <svg
                  className="w-4 h-4 text-emerald-500 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z"
                  />
                </svg>
                <span>{t.hero.noSignUpBadge}</span>
              </div>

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

              {/* Single-Row Event-Type Category Pill Tabs */}
              <div className="mt-6 flex items-center justify-center gap-1.5 flex-wrap">
                {buyAndSellFilters.EVENT_TYPES.map((type, idx) => {
                  const isActive =
                    type === "All"
                      ? selectedEventType.includes("All") || selectedEventType.length === 0
                      : selectedEventType.includes(type);
                  const label = t.filterBar.eventTypeLabels[idx] ?? type;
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
              <span className="text-xs font-bold text-slate-700 dark:text-violet-100 uppercase tracking-wider flex items-center gap-1.5">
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
                {t.hero.limitedTime}
              </span>
              <button
                onClick={() => setShowDealsModal(true)}
                className="btn-red inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-black cursor-pointer"
              >
                <svg
                  className="w-3.5 h-3.5"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                  <circle cx="7" cy="7" r="1.5" fill="white" />
                </svg>
                <span>{t.hero.getBestDeals}</span>
              </button>
            </div>
          )}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <div className="grid gap-4 lg:grid-cols-[2.4fr_1fr] items-stretch">
          <div className="ticket-art glass rounded-2xl border border-white/25 dark:border-white/12 overflow-hidden relative min-h-65 shadow-xl">
            <ImageCarousel />
          </div>

          <div className="glass-red rounded-2xl border border-accent/25 p-6 shadow-xl flex flex-col justify-between min-h-65 relative overflow-hidden">
            <div className="pointer-events-none absolute -right-10 -bottom-10 w-36 h-36 rounded-full bg-accent/20 blur-2xl" />
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/15 border border-amber-400/25 px-3 py-1 text-xs font-black uppercase tracking-[0.25em] text-amber-600 dark:text-amber-300">
                {t.promoBanner.badge}
              </div>
              <h2 className="mt-4 text-2xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-tight">
                {t.promoBanner.heading}
              </h2>
              <p className="mt-3 text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
                {t.promoBanner.body}{" "}
                <strong className="text-emerald-600 dark:text-emerald-400 font-bold block mt-1">
                  {t.promoBanner.noSignUp}
                </strong>
              </p>
            </div>
            <div className="relative z-10 mt-6 flex flex-wrap gap-3">
              <button
                onClick={() => openAuthModal({ mode: "signup", role: "organizer" })}
                className="btn-red flex-1 min-w-45 inline-flex items-center justify-center gap-2 px-4 py-3 text-sm cursor-pointer text-center"
              >
                {t.promoBanner.createEvent}
              </button>
              <button
                onClick={() => setShowDealsModal(true)}
                className="btn-ghost flex-1 min-w-35 inline-flex items-center justify-center gap-2 px-4 py-3 text-sm cursor-pointer text-center bg-white/40 dark:bg-white/5"
              >
                {t.promoBanner.seeDeals}
              </button>
            </div>
          </div>
        </div>
      </section>

      <main className="catalog mt-5 pb-16 min-h-screen relative">
        <div
          className="orb w-100 h-100 bg-primary-light -left-25 top-[50%]"
          style={{ opacity: 0.03 }}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Sponsored Logo Grid – only on page 1 */}
          {safePage === 1 && (
            <>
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
                      className={`shrink-0 snap-center flex items-center gap-2 px-4 py-2.5 border rounded-lg shadow-sm transition-colors ${
                        isActive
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

              {/* Mobile Spotlight Festival */}
              {spotlightFestivals.length > 0 && (
                <div className="lg:hidden mt-6 flex flex-col gap-2">
                  <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-1">
                    {t.spotlight.spotlightFestival}
                  </div>
                  <div className="w-full max-w-sm">
                    <FeaturedFestivalCard fest={spotlightFestivals[0]} />
                  </div>
                </div>
              )}

              {/* Mobile Featured Festival Card */}
              {featuredFestivals.length > 0 && (
                <div className="lg:hidden mt-6 flex flex-col gap-2">
                  <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-1">
                    {t.spotlight.featuredFestival}
                  </div>
                  <div className="w-full max-w-sm">
                    <ShowcaseCard fest={featuredFestivals[0]} isUpcoming={false} />
                  </div>
                </div>
              )}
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
                entryFeeMax={entryFeeMax}
                onEntryFeeMaxChange={(value) => {
                  setEntryFeeMax(value);
                  setCurrentPage(1);
                }}
                yearsRunningMax={yearsRunningMax}
                onYearsRunningMaxChange={(value) => {
                  setYearsRunningMax(value);
                  setCurrentPage(1);
                }}
                currencies={currencies}
                priceCurrency={priceCurrency}
                onPriceCurrencyChange={(code) => { setCurrencyChoice(code); setCurrentPage(1); }}
                selectedLanguage={selectedLanguage}
                onLanguageChange={(value) => {
                  setSelectedLanguage(value);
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
                spotlightFestival={spotlightFestivals[0] ?? null}
                featuredFestival={featuredFestivals[0]}
                activeQuickFilter={quickFilter}
                onQuickFilterChange={(id) => {
                  setQuickFilter(quickFilter === id ? null : id);
                  setCurrentPage(1);
                }}
                entryFeeMax={entryFeeMax}
                onEntryFeeMaxChange={(value) => {
                  setEntryFeeMax(value);
                  setCurrentPage(1);
                }}
                yearsRunningMax={yearsRunningMax}
                onYearsRunningMaxChange={(value) => {
                  setYearsRunningMax(value);
                  setCurrentPage(1);
                }}
                currencies={currencies}
                priceCurrency={priceCurrency}
                onPriceCurrencyChange={(code) => { setCurrencyChoice(code); setCurrentPage(1); }}
                selectedLanguage={selectedLanguage}
                onLanguageChange={(value) => {
                  setSelectedLanguage(value);
                  setCurrentPage(1);
                }}
              />
            </div>

            {/* Main Content */}
            <div className="flex-1 min-w-0">
              {failed ? <CatalogError retry={() => { setFailed(false); setLoadingFestivals(true); retry(n => n + 1); }} /> : loadingFestivals ? (
                <ListingSkeleton />
              ) : paginatedList.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {paginatedList.map((fest, idx) => (
                    <Fragment key={fest.id}>
                      <FestivalCard fest={fest} startingPrice={prices[fest.id]} />
                      {idx === 2 && (
                        <div className="col-span-full">
                          <PromoCard
                            onClickDeals={() => setShowDealsModal(true)}
                          />
                        </div>
                      )}
                    </Fragment>
                  ))}
                </div>
              ) : (
                <div className="text-center py-20">
                  <SearchX className="mx-auto text-accent mb-4" size={42} />
                  <h3 className="text-xl font-bold text-slate-700 dark:text-slate-300 mb-2">
                    {t.results.noneFound}
                  </h3>
                  <p className="text-slate-500 text-sm">
                    {t.results.tryAdjusting}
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
                    {formatDict(t.results.showing, {
                      from: (safePage - 1) * ITEMS_PER_PAGE + 1,
                      to: Math.min(safePage * ITEMS_PER_PAGE, filtered.length),
                      total: filtered.length,
                    })}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {/* Prev */}
                    <button
                      onClick={() => goToPage(safePage - 1)}
                      disabled={safePage === 1}
                      className={`w-9 h-9 rounded-lg flex items-center justify-center border text-sm font-semibold transition-all duration-200 ${
                        safePage === 1
                          ? "border-slate-200 dark:border-slate-800 text-slate-300 dark:text-slate-700 cursor-not-allowed"
                          : "border-red/40 text-red hover:bg-red hover:text-white hover:border-red"
                      }`}
                      aria-label={t.results.prevPage}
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
                          className={`w-9 h-9 rounded-lg flex items-center justify-center text-sm font-semibold transition-all duration-200 border ${
                            safePage === p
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
                      className={`w-9 h-9 rounded-lg flex items-center justify-center border text-sm font-semibold transition-all duration-200 ${
                        safePage === totalPages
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
            aria-label={t.floatingDeals.ariaLabel}
          >
            {/* Pulsing gift/tag icon */}
            <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-lg bg-slate-950/20 opacity-75"></span>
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
            <span className="bg-slate-950 text-amber-500 text-[10px] font-black px-1.5 py-0.5 rounded-lg uppercase tracking-wider group-hover:bg-red group-hover:text-white transition-colors">
              {formatDict(t.floatingDeals.badge, { value: maxDealDiscount })}
            </span>
          </button>
        )}
      </main>
      <Footer />
    </>
  );
}
