"use client";

import { formatMoney } from "@/lib/currency";
import { useCurrency } from "@/context/CurrencyContext";
import Artwork from "@/components/Artwork";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Festival } from "@/lib/data";
import { MembershipBadge } from "@/components/MembershipBadge";
import { useBuyTicketGuard, BuyTicketGateModal } from "@/components/BuyTicketGateModal";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries, formatDict } from "@/lib/i18n/pages/buyAndSell";

/* ── SVG icons ── */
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
function IconStar() {
  return (
    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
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

export default function FestivalCard({ fest, startingPrice }: { fest: Festival; startingPrice?: number }) {
  const t = usePageDict(pageDictionaries);
  const router = useRouter();
  const { formatConverted } = useCurrency();
  const [isFav, setIsFav] = useState(false);
  const { gateOpen, setGateOpen, guardBuyClick } = useBuyTicketGuard();

  return (
    <>
    <div
      className="result-card cinema-card-holo relative glass rounded-3xl overflow-hidden group cursor-pointer flex flex-col h-full border border-slate-200/80 dark:border-white/15 hover:border-violet-400/60"
      onClick={() => router.push(`/festivals/${fest.slug ?? fest.id}`)}
    >
      {fest.isSponsored && (
        <div className="absolute -left-7 top-4 z-20 -rotate-45 pointer-events-none">
          <span className="flex min-w-28 items-center justify-center gap-1 bg-linear-to-r from-[#8a6110] via-[#b8860b] to-[#e0b84d] px-3 py-1 text-[8px] font-black tracking-[0.18em] text-white shadow-lg">
            <IconStar />
            {t.card.sponsored}
          </span>
        </div>
      )}

      {/* ── Top 16:10 Media Header ── */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900 border-b border-slate-200/60 dark:border-white/10 shrink-0">
        {(fest.image || fest.logo) && (
          <Artwork
            loading="lazy"
            src={fest.image || fest.logo}
            fallback={fest.logo}
            alt={fest.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#070816]/85 via-transparent to-black/35" />

        {/* Top-left badges */}
        <div className={`absolute top-3 ${fest.isSponsored ? "left-16" : "left-3"} right-20 z-10 flex flex-wrap items-center gap-1.5`}>
          <MembershipBadge membership={fest.membership} size="sm" showStandard />
          {fest.badge === "NEW" && (
            <span className={`text-[9px] font-bold border px-2 py-0.5 rounded-full backdrop-blur-md inline-flex items-center gap-0.5 ${fest.badgeColor}`}>
              <IconSparkle />
              {fest.badge}
            </span>
          )}
        </div>

        {/* Top-right Verified Status Pill */}
        {fest.isVerified && (
          <span
            className="absolute top-3 right-3 z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border bg-slate-950/75 text-emerald-400 border-emerald-400/35 backdrop-blur-md shadow-sm"
            title={t.card.verifiedFestival}
          >
            <IconCheck />
            {t.card.verified}
          </span>
        )}

        {/* Bottom overlapping Price & Discount Pill */}
        <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between gap-2">
          {fest.buyerCouponCode && fest.buyerCouponDiscount ? (
            <span
              title={formatDict(t.card.useCode, { code: fest.buyerCouponCode })}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/85 text-slate-950 border border-emerald-300/60 backdrop-blur-md shadow-sm cursor-help"
            >
              <IconTag />
              {formatDict(t.card.percentOff, { value: fest.buyerCouponDiscount })}
            </span>
          ) : (
            <span />
          )}
          {startingPrice != null && (
            <div
              title={`Original ticket price: ${formatMoney(startingPrice, fest.currency)}`}
              className="inline-flex items-center gap-1.5 text-white text-xs font-extrabold px-3.5 py-1.5 rounded-full bg-linear-to-r from-violet-600/95 via-fuchsia-600/90 to-indigo-600/95 border border-white/35 backdrop-blur-md shadow-[0_6px_22px_rgba(124,58,237,0.45),inset_0_1px_0_rgba(255,255,255,0.45)]"
            >
              <IconTicket />
              From {formatConverted(startingPrice, fest.currency)}
            </div>
          )}
        </div>
      </div>

      {/* ── Body ── */}
      <div className="flex-1 p-5 flex flex-col gap-3 min-w-0">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug line-clamp-2 group-hover:text-accent transition-colors">
            {fest.name}
          </h3>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1 truncate max-w-[165px]">
              <IconPin />
              <span className="truncate">{fest.location}</span>
            </span>
            <span className="text-slate-300 dark:text-slate-600">•</span>
            <span className="shrink-0">{formatDict(t.card.yearsRunning, { value: fest.yearsRunning })}</span>
          </div>
        </div>

        {/* Category Tags */}
        <div className="flex flex-wrap items-center gap-1.5">
          {fest.eventTypes.slice(0, 3).map((type) => (
            <span
              key={type}
              className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100/90 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/10"
            >
              {type}
            </span>
          ))}
          {fest.accrredited && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/30">
              <IconCheck /> {t.card.academyQualify}
            </span>
          )}
        </div>

        {/* Dates */}
        <div className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5">
            <IconCalendar />
            <span className="text-slate-400 shrink-0">{t.card.eventDate}</span>
            <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
              {fest.eventDate}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <IconClock />
            <span className="text-slate-400 shrink-0">{t.card.eventTiming}</span>
            <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
              {fest.fromTime || t.card.defaultFromTime} - {fest.toTime || t.card.defaultToTime} ({fest.timezone || t.card.defaultTimezone})
            </span>
          </div>
        </div>

        {/* Footer CTA Bar — collectible ticket perforation seam */}
        <div className="cinema-pass-perf -mx-5 px-5 mt-auto pt-3.5 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {fest.hasTickets ? (
              <Link
                href={"/festivals/checkout?slug=" + encodeURIComponent(fest.slug ?? fest.id)}
                className="btn-red text-white inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[11px] font-bold transition-all"
                onClick={(e) => { e.stopPropagation(); guardBuyClick(e); }}
              >
                <IconTicket /> {t.card.buyTicket}
              </Link>
            ) : (
              <Link
                href={"/festivals/" + (fest.slug ?? fest.id)}
                className="btn-ghost inline-flex items-center gap-1 px-3 py-2 rounded-full text-[11px]"
                onClick={(e) => e.stopPropagation()}
              >
                <IconExternalLink /> {t.card.viewFestival}
              </Link>
            )}
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsFav(!isFav);
            }}
            aria-label="Save festival" aria-pressed={isFav}
            className={`shrink-0 w-9 h-9 rounded-full flex items-center justify-center border transition-all duration-200 cursor-pointer ${isFav ? "bg-red text-white border-red shadow-md shadow-red/20" : "bg-slate-100 dark:bg-white/[0.06] text-slate-400 border-slate-200 dark:border-white/12 hover:text-red hover:border-red"}`}
          >
            {isFav ? <IconHeartFilled /> : <IconHeart />}
          </button>
        </div>
      </div>
    </div>
    <BuyTicketGateModal open={gateOpen} onClose={() => setGateOpen(false)} />
    </>
  );
}
