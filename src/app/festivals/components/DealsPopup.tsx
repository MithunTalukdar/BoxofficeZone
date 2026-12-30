"use client";

import React, { useState, useEffect } from "react";
import type { Festival } from "@/lib/data";
import Artwork from "@/components/Artwork";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries, formatDict } from "@/lib/i18n/pages/festivalsListing";

/* ── SVG Icons ── */
function IconClose() {
  return (
    <svg
      className="w-5 h-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6 18L18 6M6 6l12 12"
      />
    </svg>
  );
}

function IconCopy() {
  return (
    <svg
      className="w-4 h-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg
      className="w-4 h-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      viewBox="0 0 24 24"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function IconTag() {
  return (
    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <circle cx="7" cy="7" r="1.5" fill="white" />
    </svg>
  );
}

function IconPin() {
  return (
    <svg
      className="w-3 h-3"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
    </svg>
  );
}

function IconCalendar() {
  return (
    <svg
      className="w-3.5 h-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}

function IconArrowRight() {
  return (
    <svg
      className="w-4 h-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}

function IconGift() {
  return (
    <svg
      className="w-5 h-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <polyline points="20 12 20 22 4 22 4 12" />
      <rect x="2" y="7" width="20" height="5" />
      <line x1="12" y1="22" x2="12" y2="7" />
      <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
      <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
    </svg>
  );
}

interface DealsPopupProps {
  allFestivals: Festival[];
  showDealsModal?: boolean;
  setShowDealsModal?: (show: boolean) => void;
}

// Simple deterministic pseudo-random generator to satisfy React's render purity requirements
const getPseudoRandom = (seed: number) => {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
};

export default function DealsPopup({
  allFestivals,
  showDealsModal: externalShowDealsModal,
  setShowDealsModal: externalSetShowDealsModal,
}: DealsPopupProps) {
  const t = usePageDict(pageDictionaries);
  const [showPromoPopup, setShowPromoPopup] = useState(false);
  const [internalShowDealsModal, setInternalShowDealsModal] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [isDealsModalReady, setIsDealsModalReady] = useState(false);

  // Determine whether to use internal or external modal state
  const isDealsOpen =
    externalShowDealsModal !== undefined
      ? externalShowDealsModal
      : internalShowDealsModal;
  const setIsDealsOpen =
    externalSetShowDealsModal !== undefined
      ? externalSetShowDealsModal
      : setInternalShowDealsModal;

  // Filter festivals that have coupons
  const dealFestivals = allFestivals.filter(
    (f) => f.creatorCouponCode && f.creatorCouponDiscount,
  );
  const maxDiscount = dealFestivals.reduce(
    (max, f) => Math.max(max, f.creatorCouponDiscount ?? 0),
    0,
  );

  useEffect(() => {
    // Wait for festivals to load, and never show the promo if there are no active deals
    if (dealFestivals.length === 0) return;
    // Only auto-open the popup if it has not been shown in this tab session
    const hasSeenDeals = sessionStorage.getItem("hasSeenFestivalDeals");
    if (!hasSeenDeals) {
      const timer = setTimeout(() => {
        setShowPromoPopup(true);
      }, 3000); // Elegant delay after load
      return () => clearTimeout(timer);
    }
  }, [dealFestivals.length]);

  // Handle delay for opening deals modal
  useEffect(() => {
    if (isDealsOpen) {
      const delayTimer = setTimeout(() => {
        setIsDealsModalReady(true);
      }, 400); // Delay before showing the deals modal
      return () => {
        clearTimeout(delayTimer);
        setIsDealsModalReady(false);
      };
    }
  }, [isDealsOpen]);

  const handleOpenDeals = () => {
    sessionStorage.setItem("hasSeenFestivalDeals", "true");
    setShowPromoPopup(false);
    setIsDealsOpen(true);
  };

  const handleClosePromo = () => {
    sessionStorage.setItem("hasSeenFestivalDeals", "true");
    setShowPromoPopup(false);
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setShowConfetti(true);

    // Auto reset copied state after 3s
    setTimeout(() => {
      setCopiedCode(null);
    }, 3000);

    // Auto reset confetti after 4s
    setTimeout(() => {
      setShowConfetti(false);
    }, 4000);
  };

  return (
    <>
      {/* ── PART 1: INTRO DEAL POPUP (BANNER) ── */}
      {showPromoPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md transition-opacity duration-300">
          <div
            className="relative w-full max-w-lg overflow-hidden rounded-2xl glass shadow-2xl border border-slate-200/50 dark:border-slate-800/50 flex flex-col transform transition-transform duration-300 scale-100"
            role="dialog"
            aria-modal="true"
          >
            {/* Elegant glowing background orb inside the popup */}
            <div className="absolute -top-24 -right-24 w-48 h-48 bg-violet-500/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-fuchsia-500/10 rounded-full blur-3xl pointer-events-none" />

            {/* Close Button */}
            <button
              onClick={handleClosePromo}
              className="absolute top-4 right-4 z-10 p-1.5 rounded-full bg-white/20 dark:bg-black/30 text-slate-700 dark:text-slate-200 hover:bg-white/40 dark:hover:bg-black/50 transition-colors shadow-sm focus:outline-none"
              aria-label={t.dealsPopup.closeAria}
            >
              <IconClose />
            </button>

            {/* Promo Header Image */}
            <div className="relative w-full h-52 overflow-hidden">
              <Artwork
                fallback="/stage.webp"
                src="https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=600&h=350&q=80"
                alt="Festival Deals Crowd Banner"
                className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
              />
              {/* Image dark overlay gradient */}
              <div className="absolute inset-0 bg-linear-to-t from-slate-950 via-slate-900/40 to-transparent" />

              {/* Overlay Badge */}
              <div className="absolute bottom-4 left-6 flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-600 text-white text-xs font-black uppercase tracking-wider shadow-lg">
                <IconTag />
                <span>{t.dealsPopup.specialPromotion}</span>
              </div>
            </div>

            {/* Content Details */}
            <div className="p-6 sm:p-8 text-center flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-violet-500/10 dark:bg-violet-500/25 flex items-center justify-center text-violet-600 dark:text-violet-400 mb-3 shrink-0 animate-pulse">
                <IconGift />
              </div>
              <span className="text-[11px] font-black uppercase tracking-[0.2em] text-violet-600 dark:text-violet-400 mb-2">
                {t.dealsPopup.limitedTimeOffer}
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white leading-tight">
                {t.dealsPopup.introHeadingBefore} <span className="bg-gradient-to-r from-violet-500 to-fuchsia-500 bg-clip-text text-transparent">{t.dealsPopup.introHeadingHighlight}</span> {t.dealsPopup.introHeadingAfter}
              </h2>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-md">
                {t.dealsPopup.introBodyBefore}{" "}
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {formatDict(t.dealsPopup.introBodyDiscount, { value: maxDiscount })}
                </span>{" "}
                {t.dealsPopup.introBodyAfter}
              </p>

              {/* Action Buttons */}
              <div className="mt-6 w-full flex flex-col gap-2.5">
                <button
                  onClick={handleOpenDeals}
                  className="w-full bg-violet-600 hover:bg-violet-700 text-white rounded-lg py-3 px-6 text-sm font-bold flex items-center justify-center gap-2 hover:scale-[1.02] transition-transform shadow-lg shadow-violet-500/20 cursor-pointer"
                >
                  <span>{t.dealsPopup.openDeals}</span>
                  <IconArrowRight />
                </button>
                <button
                  onClick={handleClosePromo}
                  className="text-xs font-semibold text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors py-1 cursor-pointer"
                >
                  {t.dealsPopup.noThanks}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── PART 2: ALL COUPONS PORTAL MODAL ── */}
      {isDealsOpen && isDealsModalReady && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-md transition-opacity duration-300 overflow-y-auto">
          {/* Confetti Animation Effect (Pure CSS elements) */}
          {showConfetti && (
            <div className="absolute inset-0 pointer-events-none z-50 overflow-hidden">
              {Array.from({ length: 30 }).map((_, idx) => {
                const randomX = getPseudoRandom(idx * 12.34) * 100; // random horizontal start %
                const randomDelay = getPseudoRandom(idx * 56.78) * 2; // random animation delay
                const randomRotation = getPseudoRandom(idx * 90.12) * 360;
                const colors = [
                  "#0177cf",
                  "#e22635",
                  "#1cac78",
                  "#e0b84d",
                  "#a855f7",
                ];
                const randomColor =
                  colors[Math.floor(getPseudoRandom(idx * 34.56) * colors.length)];

                return (
                  <div
                    key={idx}
                    className="absolute top-0 w-2.5 h-2.5 rounded-sm animate-fall"
                    style={{
                      left: `${randomX}%`,
                      backgroundColor: randomColor,
                      animation: `fall 3s linear infinite`,
                      animationDelay: `${randomDelay}s`,
                      transform: `rotate(${randomRotation}deg)`,
                      opacity: 0.8,
                    }}
                  />
                );
              })}
              <style>{`
                @keyframes fall {
                  0% { transform: translateY(-20px) rotate(0deg); opacity: 1; }
                  100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
                }
              `}</style>
            </div>
          )}

          {/* Modal Card wrapper */}
          <div
            className="relative w-full max-w-4xl max-h-[85vh] overflow-hidden rounded-2xl glass shadow-2xl border border-slate-200/60 dark:border-slate-800/60 flex flex-col transform transition-all duration-300 scale-100 my-auto"
            role="dialog"
            aria-modal="true"
          >
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-200/50 dark:border-slate-800/50 flex items-center justify-between bg-white/20 dark:bg-black/20 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-violet-500/10 dark:bg-violet-500/20 flex items-center justify-center text-violet-600 dark:text-violet-400 shrink-0">
                  <IconGift />
                </div>
                <div>
                  <h3 className="font-serif text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                    {t.dealsPopup.modalTitle}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {t.dealsPopup.modalSubtitle}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsDealsOpen(false)}
                className="p-1.5 rounded-full hover:bg-slate-200/50 dark:hover:bg-slate-800/50 text-slate-500 dark:text-slate-400 transition-colors focus:outline-none"
                aria-label={t.dealsPopup.closePortalAria}
              >
                <IconClose />
              </button>
            </div>

            {/* Modal Body (Scrollable List of Horizontal Event Cards) */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 no-scrollbar">
              {copiedCode && (
                <div className="flex items-center gap-2 p-3 bg-violet-500/10 border border-violet-500/20 text-violet-600 dark:text-violet-400 text-sm font-semibold rounded-lg animate-pulse mb-2 shrink-0">
                  <IconCheck />
                  <span>
                    {t.dealsPopup.copiedMessagePrefix} &quot;{copiedCode}&quot;{" "}
                    {t.dealsPopup.copiedMessageSuffix}
                  </span>
                </div>
              )}

              {dealFestivals.length > 0 ? (
                dealFestivals.map((fest) => (
                  <div
                    key={fest.id}
                    className="group relative flex flex-col sm:flex-row items-center border border-slate-200/60 dark:border-slate-800/60 rounded-lg overflow-hidden bg-white/40 dark:bg-slate-900/40 hover:bg-white/70 dark:hover:bg-slate-900/60 transition-all duration-200 shadow-sm hover:shadow-md hover:border-violet-500/20"
                  >
                    {/* Left: Thumbnail/Banner */}
                    <div className="relative w-full sm:w-44 h-32 shrink-0 self-stretch border-b sm:border-b-0 sm:border-r border-slate-200/50 dark:border-slate-800/50 overflow-hidden">
                      <Artwork
                        fallback={fest.logo}
                        src={fest.image}
                        alt={fest.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      {/* Category Label Overlay */}
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded text-[9px] font-bold bg-slate-950/80 text-white backdrop-blur-xs">
                        {fest.category}
                      </span>
                    </div>

                    {/* Middle: Details content */}
                    <div className="flex-1 p-4 sm:p-5 flex flex-col gap-1.5 w-full min-w-0">
                      <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
                        <div className="min-w-0">
                          <h4 className="text-base font-extrabold text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors truncate">
                            {fest.name}
                          </h4>
                          <div className="flex items-center gap-1.5 mt-0.5 text-xs text-slate-500">
                            <span className="flex items-center gap-1">
                              <IconPin />
                              {fest.location}
                            </span>
                            <span>•</span>
                            <span className="font-semibold text-violet-600 dark:text-violet-400">
                              {fest.eventTypes[0]}
                            </span>
                          </div>
                        </div>

                        {/* Discount Flag */}
                        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20 shrink-0">
                          <IconTag />
                          <span>{fest.creatorCouponDiscount}{t.dealsPopup.offSuffix}</span>
                        </div>
                      </div>

                      {/* Tag badges row */}
                      <div className="flex flex-wrap items-center gap-1 mt-1">
                        {fest.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/50 dark:border-slate-800/50"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      {/* Event/Deadline Details */}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-200/30 dark:border-slate-800/30 pt-2">
                        <span className="flex items-center gap-1">
                          <IconCalendar />
                          <span className="text-slate-400">{t.dealsPopup.eventLabel}</span>{" "}
                          {fest.eventDate}
                        </span>
                        <span>•</span>
                        <span>
                          {t.dealsPopup.deadlineLabel}{" "}
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {fest.nextDeadline}
                          </span>
                        </span>
                      </div>
                    </div>

                    {/* Right: Coupon & Redeem Panel */}
                    <div className="p-4 sm:p-5 shrink-0 w-full sm:w-56 border-t sm:border-t-0 sm:border-l border-slate-200/50 dark:border-slate-800/50 flex flex-col justify-center items-stretch gap-2.5 bg-slate-50/50 dark:bg-slate-950/20">
                      {/* Copyable Coupon Box */}
                      <button
                        onClick={() => handleCopyCode(fest.creatorCouponCode || "")}
                        className={`group/copy relative w-full flex items-center justify-between px-3.5 py-2 rounded-lg border-2 border-dashed font-mono text-sm font-bold uppercase transition-all duration-200 cursor-pointer ${copiedCode === fest.creatorCouponCode
                          ? "bg-violet-500/10 text-violet-500 border-violet-500/50"
                          : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-violet-500 hover:text-violet-500"
                          }`}
                        title={t.dealsPopup.copyCodeTitle}
                      >
                        <span className="tracking-wider">
                          {fest.creatorCouponCode}
                        </span>
                        <span className="shrink-0 transition-transform duration-200 group-hover/copy:scale-110">
                          {copiedCode === fest.creatorCouponCode ? (
                            <IconCheck />
                          ) : (
                            <IconCopy />
                          )}
                        </span>
                      </button>

                      {/* Action Button */}
                      <button
                        onClick={() => handleCopyCode(fest.creatorCouponCode || "")}
                        className={`w-full py-2 px-4 rounded-lg text-xs font-bold transition-all duration-200 text-center cursor-pointer ${copiedCode === fest.creatorCouponCode
                          ? "bg-violet-600 hover:bg-violet-700 text-white shadow-md shadow-violet-500/15"
                          : "bg-violet-600 hover:bg-violet-700 text-white hover:scale-[1.02] shadow-sm hover:shadow-violet-600/10"
                          }`}
                      >
                        {copiedCode === fest.creatorCouponCode
                          ? t.dealsPopup.codeCopied
                          : t.dealsPopup.redeemNow}
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 flex flex-col items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mb-2">
                    <svg
                      className="w-6 h-6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                    >
                      <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
                      <path d="M13 5v2M13 17v2M13 11v2" />
                    </svg>
                  </div>
                  <p className="mt-2 text-slate-500 font-semibold text-sm">
                    {t.dealsPopup.noDeals}
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200/50 dark:border-slate-800/50 bg-slate-50/50 dark:bg-black/20 text-center shrink-0">
              <button
                onClick={() => setIsDealsOpen(false)}
                className="btn-ghost py-2 px-6 text-xs font-bold"
              >
                {t.dealsPopup.footerClose}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
