"use client";

import Link from "next/link";
import Artwork from "@/components/Artwork";
import { useRef, useState, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, FreeMode } from "swiper/modules";
import type { Swiper as SwiperType } from "swiper";
import "swiper/css";
import "swiper/css/free-mode";
import type { FestivalCardData } from "@/lib/festival-mapper";
import { MembershipBadge } from "@/components/MembershipBadge";
import { useBuyTicketGuard, BuyTicketGateModal, useSubmitProjectGuard, SubmitProjectGateModal } from "@/components/BuyTicketGateModal";
import { useLanguage } from "@/context/LanguageContext";

/* ── icons ── */
function IconHeart() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}
function IconHeartFilled() {
  return (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}
function IconPin() {
  return (
    <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
    </svg>
  );
}
function IconCalendar() {
  return (
    <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}
function IconChevronLeft() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path d="M15 19l-7-7 7-7" />
    </svg>
  );
}
function IconChevronRight() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}
function IconSparkle() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
function IconClock() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </svg>
  );
}
function IconArrowRight() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path d="M5 12h14m-7-7 7 7-7 7" />
    </svg>
  );
}
function IconTicket() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
      <path d="M13 5v2M13 17v2M13 11v2" />
    </svg>
  );
}
function IconExternalLink() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}
function IconStar() {
  return (
    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  );
}
function IconCheck() {
  return (
    <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <polyline points="20 6 9 17 4 12" />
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

/* ── Card ── */
export function FestivalCard({ fest, isUpcoming }: { fest: FestivalCardData; isUpcoming: boolean }) {
  const { t } = useLanguage();
  const [isFavorited, setIsFavorited] = useState(false);
  const { gateOpen, setGateOpen, guardBuyClick } = useBuyTicketGuard();
  const { gateOpen: submitGateOpen, setGateOpen: setSubmitGateOpen, guardSubmitClick } = useSubmitProjectGuard();
  const festivalKey = encodeURIComponent(fest.slug || fest.id);
  const festivalUrl = `/festivals/${festivalKey}`;

  return (
    <>
    <div className="poster glass rounded-lg overflow-hidden group cursor-pointer h-full flex flex-col w-full">
      <Link className="poster-link" href={festivalUrl} aria-label={fest.name} tabIndex={-1} />
      {/* Banner Image */}
      <div className="poster-art relative aspect-[16/9] overflow-hidden shrink-0 bg-slate-200 dark:bg-slate-800">
        {fest.image && (
          <Artwork
            src={fest.image} fallback={fest.logo}
            alt={fest.name}
            className="w-full h-full object-cover transition-all duration-500 group-hover:brightness-110"
          />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-black/60 via-black/10 to-transparent" />
        {fest.eventDate && <span className="poster-date"><IconCalendar /> {fest.eventDate}</span>}

        {/* Left badges */}
        <div className="absolute right-3 top-3 z-20 rounded-full bg-slate-950/90" hidden={!fest.badge}>
          <span className={`text-[10px] font-bold border px-2.5 py-1 rounded-full backdrop-blur-sm flex items-center gap-1 ${fest.badgeColor}`}>
            {isUpcoming ? <IconClock /> : <IconSparkle />}
            {fest.badge}
          </span>
        </div>

        {fest.isSponsored && (
          <div className="absolute -left-8.5 top-6.25 z-10 -rotate-45">
            <span className="flex min-w-37.5 items-center justify-center gap-1.5 bg-linear-to-r from-[#8a6110] via-[#b8860b] to-[#e0b84d] px-4 py-1.5 text-[9px] font-black tracking-[0.22em] text-white shadow-lg">
              <IconStar />
              {t("home.showcase.sponsored")}
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="relative -mt-9 flex flex-1 flex-col gap-3 p-4 pt-0">
        {/* Logo with Heart - Centered */}
        <div className="relative flex justify-center">
          <div className="relative z-10">
            {fest.logo ? (
              <Artwork
                src={fest.logo}
                fallback={fest.image} alt={`${fest.name} logo`}
                className="h-18 w-18 rounded-lg object-cover border-4 border-white dark:border-slate-900 shadow-lg"
              />
            ) : (
              <div className="h-18 w-18 rounded-lg border-4 border-white dark:border-slate-900 shadow-lg bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-2xl font-bold text-slate-400">
                {fest.name[0]?.toUpperCase() ?? "?"}
              </div>
            )}
          </div>
          {/* Heart Icon - Right side below banner */}
          <button
            aria-label={t("nav.wishlist")}
            aria-pressed={isFavorited}
            onClick={(e) => {
              e.stopPropagation();
              setIsFavorited(!isFavorited);
            }}
            className={`absolute right-0 top-11 z-10 h-8 w-8 rounded-full flex items-center justify-center border-2 transition-all duration-200 ${isFavorited
              ? "bg-red text-white border-red shadow-lg"
              : "bg-white dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700 hover:text-red hover:border-red"
              }`}
          >
            {isFavorited ? <IconHeartFilled /> : <IconHeart />}
          </button>
        </div>

        {/* Festival Name & Location */}
        <div className="text-center">
          {/* Always two lines tall, so a short name doesn't shift the rest of the card */}
          <div className="mb-1 flex min-h-9 items-center justify-center sm:min-h-10">
            <h3 className="line-clamp-2 text-sm font-bold leading-tight text-slate-900 transition-colors group-hover:text-red dark:text-white sm:text-base">
              {fest.name}
            </h3>
          </div>
          <div className="flex items-center justify-center gap-1.5 text-slate-500 dark:text-slate-400 text-xs">
            <IconPin />
            <span>{fest.location}</span>
            <span className="text-slate-300 dark:text-slate-600">•</span>
            <span>{fest.yearsRunning} {t("home.showcase.years")}</span>
          </div>
        </div>

        {/* Category */}
        <div className="text-center text-xs font-semibold uppercase tracking-[0.18em] text-slate-600 dark:text-slate-400">
          {fest.eventTypes.join(" • ")}
        </div>

        {/* Membership & Accreditation */}
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <MembershipBadge membership={fest.membership} size="xl" showStandard />
          {fest.accrredited && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              <IconCheck />
              {t("home.showcase.academyQualify")}
            </span>
          )}
        </div>

        {/* Action Buttons */}
        {/* Always two buttons tall — a lone button sits centered in the space */}
        <div className="mt-auto flex min-h-21 flex-col justify-center gap-2">
          {!fest.hasTickets && <Link
            href={festivalUrl}
            className="btn-ghost w-full text-[12px] font-bold px-4 py-2.5 flex items-center justify-center gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <IconExternalLink />
            {t("home.showcase.viewFestival")}
          </Link>}
          {fest.hasTickets ? (
            <Link
              href={`/festivals/checkout?slug=${festivalKey}`}
              className="btn-red w-full text-[12px] font-bold px-4 py-2.5 flex items-center justify-center gap-1.5"
              onClick={(e) => { e.stopPropagation(); guardBuyClick(e); }}
            >
              <IconTicket />
              {t("home.showcase.buyTickets")}
            </Link>
          ) : null}
          {!fest.submissionDeadlinePassed ? (
            <Link
              href={`${festivalUrl}?submit=1`}
              className="w-full text-[12px] font-bold text-white bg-emerald-600 px-4 py-2.5 rounded-xl hover:bg-emerald-500 transition-colors flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20"
              onClick={(e) => { e.stopPropagation(); guardSubmitClick(e); }}
            >
              <IconSend />
              {t("home.showcase.submitNow")}
            </Link>
          ) : null}
        </div>

        {/* Event Details */}
        <div className="h-14 space-y-2 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-slate-500">
              <IconCalendar />
              {t("home.showcase.eventDate")}
            </span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">{fest.eventDate}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-slate-500">
              <IconClock />
              {t("home.showcase.lastDeadline")}
            </span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">{fest.nextDeadline}</span>
          </div>
        </div>
      </div>
    </div>
    {gateOpen && createPortal(<BuyTicketGateModal open onClose={() => setGateOpen(false)} />, document.body)}
    {submitGateOpen && createPortal(<SubmitProjectGateModal open onClose={() => setSubmitGateOpen(false)} />, document.body)}
    </>
  );
}

/* ── Main Section ── */
export default function FestivalsShowcase({ newFestivals, upcomingFestivals }: {
  newFestivals: FestivalCardData[];
  upcomingFestivals: FestivalCardData[];
}) {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<"new" | "upcoming">("new");
  const swiperRef = useRef<SwiperType | null>(null);
  const [isBeginning, setIsBeginning] = useState(true);
  const [isEnd, setIsEnd] = useState(true);

  const festivals = activeTab === "new" ? newFestivals : upcomingFestivals;

  const syncArrows = () => {
    const swiper = swiperRef.current;
    if (!swiper || swiper.destroyed) return;
    setIsBeginning(swiper.isLocked || swiper.isBeginning);
    setIsEnd(swiper.isLocked || swiper.isEnd);
  };

  useLayoutEffect(() => {
    const swiper = swiperRef.current;
    if (!swiper || swiper.destroyed) return;
    swiper.update();
    swiper.slideTo(0, 0);
    syncArrows();
  }, [activeTab, festivals]);

  const handleTabChange = (tab: "new" | "upcoming") => {
    if (tab === activeTab) swiperRef.current?.slideTo(0, 0);
    else setActiveTab(tab);
  };

  return (
    <section className="showcase py-16 relative overflow-hidden">
      {/* bg orb */}
      <div className="orb w-125 h-125 bg-red top-10 -right-37.5" style={{ opacity: 0.05 }} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* ── Header ── */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="cine-reveal cine-left">
            <div className="section-label cine-kicker mb-3">{t("home.showcase.label")}</div>
            <h2 className="cine-title font-serif text-4xl md:text-5xl font-bold text-slate-900 dark:text-white leading-tight">
              {activeTab === "new" ? (
                <>{t("home.showcase.justOpened")} <span className="text-gradient">{t("home.showcase.justOpenedGradient")}</span></>
              ) : (
                <>{t("home.showcase.comingSoon")} <span className="text-gradient">{t("home.showcase.comingSoonGradient")}</span></>
              )}
            </h2>
            <p className="cine-sub text-slate-600 dark:text-slate-300 mt-2 text-sm max-w-md">
              {activeTab === "new" ? t("home.showcase.newSubtitle") : t("home.showcase.upcomingSubtitle")}
            </p>
          </div>

          {/* Controls row: tabs + arrows */}
          <div className="flex items-center gap-3 shrink-0 flex-wrap">
            {/* Tab switcher */}
            <div className="flex items-center gap-1 glass rounded-lg p-1">
              <button
                onClick={() => handleTabChange("new")}
                aria-pressed={activeTab === "new"}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${activeTab === "new"
                  ? "bg-red text-white shadow-lg shadow-red/20"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
              >
                <IconSparkle />
                {t("home.showcase.new")}
              </button>
              <button
                onClick={() => handleTabChange("upcoming")}
                aria-pressed={activeTab === "upcoming"}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${activeTab === "upcoming"
                  ? "bg-red text-white shadow-lg shadow-red/20"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
              >
                <IconClock />
                {t("home.showcase.upcoming")}
              </button>
            </div>

            {/* Prev / Next arrows */}
            <div className="hidden md:flex items-center gap-2">
              <button
                onClick={() => swiperRef.current?.slidePrev()}
                disabled={isBeginning}
                className={`w-9 h-9 rounded-full flex items-center justify-center border transition-all duration-200 ${isBeginning
                  ? "border-slate-200 dark:border-slate-800 text-slate-300 dark:text-slate-700 cursor-not-allowed"
                  : "border-red/40 text-red hover:bg-red hover:text-white hover:border-red"
                  }`}
                aria-label="Previous"
              >
                <IconChevronLeft />
              </button>
              <button
                onClick={() => swiperRef.current?.slideNext()}
                disabled={isEnd}
                className={`w-9 h-9 rounded-full flex items-center justify-center border transition-all duration-200 ${isEnd
                  ? "border-slate-200 dark:border-slate-800 text-slate-300 dark:text-slate-700 cursor-not-allowed"
                  : "border-red/40 text-red hover:bg-red hover:text-white hover:border-red"
                  }`}
                aria-label="Next"
              >
                <IconChevronRight />
              </button>
            </div>
          </div>
        </div>

        {/* ── Swiper ── */}
        <Swiper
          modules={[Navigation, FreeMode]}
          freeMode={{ enabled: true, momentum: true }}
          slidesPerView="auto"
          spaceBetween={10} //gap between cards.
          onSwiper={(swiper) => {
            swiperRef.current = swiper;
            syncArrows();
          }}
          onUpdate={syncArrows}
          onSlideChange={syncArrows}
          onFromEdge={syncArrows}
          onToEdge={syncArrows}
          onLock={syncArrows}
          onUnlock={syncArrows}
          onResize={syncArrows}
          className="overflow-visible!"
        >
          {festivals.map((fest) => (
            <SwiperSlide key={fest.id} style={{ width: "min(320px, 84vw)", flexShrink: 0, height: "auto" }}>
              <FestivalCard fest={fest} isUpcoming={activeTab === "upcoming"} />
            </SwiperSlide>
          ))}
        </Swiper>

        {/* ── Footer ── */}
        <div className="mt-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 font-semibold text-emerald-500">
              <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400 animate-pulse" />
              {activeTab === "new" ? t("home.showcase.newFestivals") : t("home.showcase.upcomingFestivals")}
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              {activeTab === "new" ? `${newFestivals.length} ${t("home.showcase.newCount")}` : `${upcomingFestivals.length} ${t("home.showcase.upcomingCount")}`}
            </span>
          </div>
          <Link
            href="/festivals"
            className="btn-ghost inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm"
          >
            {t("home.showcase.browseAll")}
            <IconArrowRight />
          </Link>
        </div>
      </div>
    </section>
  );
}
