"use client";

import Link from "next/link";
import Artwork from "@/components/Artwork";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Festival } from "@/lib/data";
import { MembershipBadge } from "@/components/MembershipBadge";
import { useBuyTicketGuard, BuyTicketGateModal, useSubmitProjectGuard, SubmitProjectGateModal } from "@/components/BuyTicketGateModal";
import { usePageDict, useLanguage } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalsListing";

/* ── SVG icons ── */
function IconStar() {
  return (
    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  );
}
function IconPin() {
  return (
    <svg
      className="w-3 h-3 shrink-0"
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
      className="w-3 h-3 shrink-0"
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
function IconClock() {
  return (
    <svg
      className="w-3.5 h-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </svg>
  );
}
function IconCheck() {
  return (
    <svg
      className="w-3 h-3"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      viewBox="0 0 24 24"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function IconHeart() {
  return (
    <svg
      className="w-4 h-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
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
function IconExternalLink() {
  return (
    <svg
      className="w-3.5 h-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}
function IconSend() {
  return (
    <svg
      className="w-3.5 h-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"
      />
    </svg>
  );
}
function IconTicket() {
  return (
    <svg
      className="w-3.5 h-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
      <path d="M13 5v2M13 17v2M13 11v2" />
    </svg>
  );
}
function IconSparkle() {
  return (
    <svg
      className="w-3 h-3"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
function IconTag() {
  return (
    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <circle cx="7" cy="7" r="1.5" fill="white" />
    </svg>
  );
}
function IconAward() {
  return (
    <svg
      className="w-3 h-3 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
    </svg>
  );
}

export default function FestivalCard({
  fest,
  isFavorite,
  onFavToggle,
}: {
  fest: Festival;
  isFavorite?: boolean;
  onFavToggle?: (fav: boolean) => void;
}) {
  const t = usePageDict(pageDictionaries);
  const { t: tLang } = useLanguage();
  const router = useRouter();
  const [localFav, setLocalFav] = useState(false);
  const isFav = isFavorite !== undefined ? isFavorite : localFav;
  const setIsFav = (val: boolean) => {
    if (onFavToggle) onFavToggle(val);
    setLocalFav(val);
  };
  const { gateOpen, setGateOpen, guardBuyClick } = useBuyTicketGuard();
  const { gateOpen: submitGateOpen, setGateOpen: setSubmitGateOpen, guardSubmitClick } = useSubmitProjectGuard();

  return (
    <>
    <div
      className="result-card fest-card cinema-card-holo relative glass rounded-[22px] overflow-hidden group cursor-pointer flex flex-col h-full border border-slate-200/80 dark:border-white/[0.12] bg-white/80 dark:bg-[#0c1022]/82 backdrop-blur-xl shadow-[0_14px_38px_-18px_rgba(15,23,42,0.18)] dark:shadow-[0_18px_46px_-18px_rgba(2,6,23,0.72)] transition-all duration-300 hover:-translate-y-1 hover:border-violet-400/65 hover:shadow-[0_22px_50px_-16px_rgba(124,58,237,0.42),0_0_0_1px_rgba(56,189,248,0.16)]"
      onClick={() => router.push(`/festivals/${fest.slug ?? fest.id}`)}
    >
      {/* Top iridescent hairline on hover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-6 top-0 h-px z-20 bg-gradient-to-r from-transparent via-violet-400/0 group-hover:via-violet-400/85 to-transparent transition-all duration-300"
      />

      {/* ── Top 16:10 Media Header ── */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900 border-b border-slate-200/60 dark:border-white/[0.08] shrink-0">
        {(fest.image || fest.logo) && (
          <Artwork
            loading="lazy"
            src={fest.image || fest.logo}
            fallback={fest.logo}
            alt={fest.name}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-108"
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#050714]/92 via-[#050714]/15 to-[#050714]/45" />

        {/* Top badge row — clean non-overlapping flex layout */}
        <div className="absolute top-3 left-3 right-3 z-10 flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {fest.isSponsored && (
              <span className="inline-flex items-center gap-1 rounded-full bg-linear-to-r from-[#8a6110] via-[#b8860b] to-[#eab308] px-2 py-0.5 text-[8.5px] font-black uppercase tracking-[0.12em] text-white border border-amber-200/40 shadow-[0_4px_12px_rgba(234,179,8,0.35)] shrink-0">
                <IconStar />
                {tLang("home.showcase.sponsored")}
              </span>
            )}
            <MembershipBadge membership={fest.membership} size="sm" showStandard />
            {fest.badge === "NEW" && (
              <span className={`text-[8.5px] font-black border px-2 py-0.5 rounded-full backdrop-blur-md inline-flex items-center gap-0.5 shrink-0 ${fest.badgeColor}`}>
                <IconSparkle />
                {fest.badge}
              </span>
            )}
          </div>

          {fest.isVerified && (
            <span
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9.5px] font-bold border bg-slate-950/75 text-emerald-300 border-emerald-400/40 backdrop-blur-md shadow-sm"
              title={t.festivalCard.verifiedFestival}
            >
              <IconCheck />
              {t.festivalCard.verified}
            </span>
          )}
        </div>

        {/* Bottom overlay badges (Accreditation intentionally hidden on cards per BOZ-22) */}
        {fest.creatorCouponCode && fest.creatorCouponDiscount && (
          <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-end gap-2">
            <span
              title={`Use code: ${fest.creatorCouponCode}`}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9.5px] font-extrabold bg-linear-to-r from-violet-600/95 to-fuchsia-600/90 text-white border border-violet-300/45 backdrop-blur-md shadow-md cursor-help"
            >
              <IconTag />
              {fest.creatorCouponDiscount}{t.festivalCard.offSuffix}
            </span>
          </div>
        )}
      </div>

      {/* ── Card Body ── */}
      <div className="flex-1 p-4 sm:p-5 flex flex-col gap-3 min-w-0">
        <div>
          <h3 className="fest-card-title text-slate-900 dark:text-white line-clamp-2 min-h-[2.6rem] group-hover:text-violet-600 dark:group-hover:text-violet-300 transition-colors">
            {fest.name}
          </h3>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5 text-[11.5px] text-slate-500 dark:text-slate-300/80">
            <span className="flex items-center gap-1 truncate max-w-[165px]">
              <span className="text-violet-500 dark:text-violet-300"><IconPin /></span>
              <span className="truncate">{fest.location}</span>
            </span>
            <span className="text-slate-300 dark:text-slate-600">•</span>
            <span className="flex items-center gap-1 shrink-0">
              <span className="text-amber-500 dark:text-amber-300"><IconAward /></span>
              <span>{fest.yearsRunning} {t.festivalCard.yearsRunning}</span>
            </span>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {fest.eventTypes.slice(0, 3).map((type) => (
            <span
              key={type}
              className="px-2.5 py-0.5 rounded-md text-[9.5px] font-bold uppercase tracking-[0.08em] bg-violet-500/[0.07] dark:bg-violet-500/12 text-violet-700 dark:text-violet-200 border border-violet-500/18 dark:border-violet-400/20"
            >
              {type}
            </span>
          ))}
        </div>

        {/* Frosted Timeline Box — zero date truncation */}
        <div className="mt-auto rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/85 dark:bg-slate-950/55 px-3 py-2.5 space-y-2">
          <div className="flex flex-col gap-0.5">
            <span className="flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-slate-400">
              <IconCalendar />
              <span>{t.festivalCard.eventDateLabel}</span>
            </span>
            <span className="text-[11.5px] font-bold text-slate-800 dark:text-slate-100 tabular-nums leading-snug">
              {fest.eventDate}
            </span>
          </div>
          <div className="h-px bg-slate-200/70 dark:bg-white/[0.06]" aria-hidden="true" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-slate-400 dark:text-slate-400">
                <IconClock />
                <span>{t.festivalCard.lastDeadlineLabel}</span>
              </span>
              <span className="text-[11.5px] font-bold text-slate-800 dark:text-slate-100 tabular-nums leading-snug whitespace-nowrap">
                {fest.nextDeadline}
              </span>
            </div>
            {fest.daysLeft !== undefined && (
              <span className="shrink-0 inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/12 px-2 py-0.5 text-[9.5px] font-bold text-amber-700 dark:text-amber-300 tabular-nums whitespace-nowrap">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" aria-hidden="true" />
                {fest.daysLeft} {t.festivalCard.daysLeftSuffix}
              </span>
            )}
          </div>
        </div>

        {/* Footer CTA Bar — perforated pass seam, crisp single row */}
        <div className="cinema-pass-perf -mx-4 sm:-mx-5 px-4 sm:px-5 pt-3 flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
            {!fest.submissionDeadlinePassed ? (
              <Link prefetch={false}
                href={`/festivals/${fest.slug ?? fest.id}?submit=1`}
                className="btn-red inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-full text-[10.5px] font-bold text-white whitespace-nowrap shadow-[0_6px_18px_rgba(124,58,237,0.38)]"
                onClick={(e) => { e.stopPropagation(); guardSubmitClick(e); }}
              >
                <IconSend /> {t.festivalCard.submitNow}
              </Link>
            ) : fest.hasTickets ? (
              <Link prefetch={false}
                href={`/festivals/checkout?slug=${fest.slug ?? fest.id}`}
                className="btn-red inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[10.5px] font-bold text-white whitespace-nowrap shadow-[0_6px_18px_rgba(124,58,237,0.38)]"
                onClick={(e) => { e.stopPropagation(); guardBuyClick(e); }}
              >
                <IconTicket /> {t.festivalCard.buyTickets}
              </Link>
            ) : null}
            {!fest.submissionDeadlinePassed && fest.hasTickets && (
              <Link prefetch={false}
                href={`/festivals/checkout?slug=${fest.slug ?? fest.id}`}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[10.5px] font-bold text-slate-700 dark:text-slate-100 bg-violet-500/[0.06] dark:bg-white/[0.06] border border-violet-500/25 dark:border-cyan-400/30 hover:border-cyan-400/75 hover:bg-violet-500/12 dark:hover:bg-white/[0.11] transition-all whitespace-nowrap"
                onClick={(e) => { e.stopPropagation(); guardBuyClick(e); }}
              >
                <IconTicket /> {t.festivalCard.buyTickets}
              </Link>
            )}
            {!fest.hasTickets && (
              <Link prefetch={false}
                href={`/festivals/${fest.slug ?? fest.id}`}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[10.5px] font-bold text-slate-600 dark:text-slate-200 bg-slate-100/80 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 hover:border-violet-400/50 hover:text-violet-700 dark:hover:text-white transition-all whitespace-nowrap"
                onClick={(e) => e.stopPropagation()}
              >
                <IconExternalLink /> {t.festivalCard.viewFestival}
              </Link>
            )}
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsFav(!isFav);
            }}
            aria-label="Save festival" aria-pressed={isFav}
            className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center border transition-all duration-200 cursor-pointer ${isFav ? "bg-linear-to-br from-rose-500 to-fuchsia-600 text-white border-rose-400/50 shadow-[0_6px_18px_rgba(244,63,94,0.4)]" : "bg-slate-100/90 dark:bg-white/[0.05] text-slate-400 border-slate-200/80 dark:border-white/12 hover:text-rose-500 hover:border-rose-400/60 hover:bg-rose-500/10"}`}
          >
            {isFav ? <IconHeartFilled /> : <IconHeart />}
          </button>
        </div>
      </div>
    </div>
    <BuyTicketGateModal open={gateOpen} onClose={() => setGateOpen(false)} />
    <SubmitProjectGateModal open={submitGateOpen} onClose={() => setSubmitGateOpen(false)} />
    </>
  );
}
