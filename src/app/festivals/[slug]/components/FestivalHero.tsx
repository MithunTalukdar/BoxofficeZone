"use client";

import ExternalScreeningEntry from "./ExternalScreeningEntry";
import Artwork from "@/components/Artwork";
import { useState, useEffect } from "react";
import Link from "next/link";
import type { Festival } from "@/lib/data";
import { MembershipBadge } from "@/components/MembershipBadge";
import { useBuyTicketGuard, BuyTicketGateModal } from "@/components/BuyTicketGateModal";
import { useUser } from "@/context/UserContext";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalDetail";

function IconBookmark() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function IconStar() {
  return (
    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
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
function IconTicket() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
      <path d="M13 5v2M13 17v2M13 11v2" />
    </svg>
  );
}
function IconShare() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  );
}
function IconPin() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
    </svg>
  );
}
function IconCalendar() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}
function IconClock() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}
function IconAward() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
    </svg>
  );
}
function IconTag() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <line x1="7" y1="7" x2="7.01" y2="7" />
    </svg>
  );
}

export default function FestivalHero({ fest, onSubmitClick }: { fest: Festival; onSubmitClick?: () => void }) {
  const { user } = useUser();
  const t = usePageDict(pageDictionaries);
  const [isSaved, setIsSaved] = useState(false);
  const { gateOpen, setGateOpen, guardBuyClick } = useBuyTicketGuard();

  const [wishlistOwner, setWishlistOwner] = useState(user?.id);
  if (wishlistOwner !== user?.id) {
    setWishlistOwner(user?.id);
    setIsSaved(false);
  }
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    const festId = String(fest.id);
    fetch("/api/v1/wishlist", { signal: controller.signal })
      .then((r) => r.json())
      .then((json) => {
        if (controller.signal.aborted) return;
        const ids = (json.data?.favorites ?? []).map((f: Festival) => String(f.id));
        setIsSaved(ids.includes(festId));
      })
      .catch(() => {});
    return () => controller.abort();
  }, [user, fest.id]);

  const toggleSaved = () => {
    const festId = String(fest.id);
    const next = !isSaved;
    setIsSaved(next);
    if (next) {
      fetch("/api/v1/wishlist/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ festivalId: festId }),
      })
        .then(() => window.dispatchEvent(new Event("wishlistUpdated")))
        .catch(() => {});
    } else {
      fetch(`/api/v1/wishlist/favorites/${festId}`, { method: "DELETE" })
        .then(() => window.dispatchEvent(new Event("wishlistUpdated")))
        .catch(() => {});
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      await navigator.share({ title: fest.name, url: window.location.href });
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert(t.hero.linkCopied);
    }
  };

  return (
    <>
    <div className="festival-hero relative w-full overflow-hidden" style={{ minHeight: 440 }}>
      {/* Cover image */}
      <div
        className="absolute inset-0 bg-center bg-cover scale-105"
        style={{ backgroundImage: `url(${fest.image})` }}
      />
      {/* Overlays — deep obsidian-indigo blend into right cover photo */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#070816]/45 via-[#070816]/72 to-[#060711]" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#060711]/92 via-[#090b1d]/75 to-transparent" />

      {/* Content */}
      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-33 pb-10">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-xs text-slate-400 mb-6">
          <Link href="/" className="hover:text-white transition-colors">{t.hero.breadcrumbHome}</Link>
          <span className="text-slate-600">/</span>
          <Link href="/festivals" className="hover:text-white transition-colors">{t.hero.breadcrumbFestivals}</Link>
          <span className="text-slate-600">/</span>
          <span className="text-slate-300 truncate min-w-0 max-w-xs">{fest.name}</span>
        </nav>

        <div className="glass rounded-3xl p-6 sm:p-8 border border-white/15 bg-[#0b0d1f]/60 backdrop-blur-2xl shadow-2xl flex flex-col md:flex-row gap-7 items-start">
          {/* Portrait Logo Crest with Top-Right Verified Badge */}
          <div className="relative shrink-0">
            <div className="w-28 h-36 md:w-44 md:h-54 rounded-2xl overflow-hidden border border-white/25 shadow-2xl bg-slate-900">
              <Artwork
                src={fest.logo}
                fallback={fest.image} alt={`${fest.name} logo`}
                className="w-full h-full object-cover"
              />
            </div>
            {fest.isVerified && (
              <span className="absolute top-2 right-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/90 text-slate-950 border border-emerald-300 shadow-lg backdrop-blur-md">
                <IconCheck /> {t.hero.verified}
              </span>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            {/* Badges row */}
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${fest.badgeColor}`}>
                {fest.badge}
              </span>
              <MembershipBadge membership={fest.membership} size="lg" />
              {fest.isSponsored && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-linear-to-r from-[#8a6110] via-[#b8860b] to-[#e0b84d] text-white shadow-md">
                  <IconStar /> {t.hero.sponsored}
                </span>
              )}
            </div>

            {/* Title */}
            <h1 className="font-serif tracking-tight text-3xl md:text-4xl lg:text-5xl font-bold text-white leading-tight mb-2">
              {fest.name}
            </h1>
            {fest.shortDescription && <p className="text-sm mb-3">{fest.shortDescription}</p>}
            {fest.promoVideo && <a className="inline-block mb-3 underline" target="_blank" rel="noopener noreferrer" href={fest.promoVideo}>Watch trailer ↗</a>}
            {fest.externalScreening && fest.slug && <ExternalScreeningEntry slug={fest.slug}/>}
            {/* Meta row */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-slate-300 mb-3.5">
              <span className="flex items-center gap-1.5">
                <IconPin />
                {fest.isOnline ? "Online event" : fest.location || fest.venues?.[0]?.name || fest.venueName || "Physical event"}
              </span>
              <span className="text-slate-600">•</span>
              <span className="flex items-center gap-1.5">
                <IconAward />
                {fest.yearsRunning} {t.hero.yearsRunning}
              </span>
              <span className="text-slate-600">•</span>
              <span className="flex items-center gap-1.5">
                <IconCalendar />
                {fest.eventDate}
              </span>
              {fest.fromTime && fest.toTime && (
                <>
                  <span className="text-slate-600">•</span>
                  <span className="flex items-center gap-1.5">
                    <IconClock />
                    {fest.fromTime} – {fest.toTime}{fest.timezone ? ` (${fest.timezone})` : ""}
                  </span>
                </>
              )}
            </div>

            {/* Tags */}
            <div className="flex flex-wrap gap-1.5 mb-5">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-violet-700 text-white">{fest.isOnline ? "Online" : "Physical"}</span>
              {fest.eventTypes.map((t) => (
                <span key={t} className="px-3 py-1 rounded-full text-[11px] font-semibold bg-white/10 text-white/85 border border-white/15 backdrop-blur-md">
                  {t}
                </span>
              ))}
              {fest.accrredited && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  <IconAward /> {t.hero.academyQualifying}
                </span>
              )}
            </div>

            {/* CTA Buttons + Circular Save/Share */}
            <div className="flex flex-wrap items-center gap-3">
              {fest.hasTickets && (
                <a
                  href={`/festivals/checkout?slug=${fest.slug ?? String(fest.id)}`}
                  onClick={guardBuyClick}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-bold text-white btn-red shadow-lg transition-all duration-200"
                >
                  <IconTicket /> {t.hero.buyTickets}
                </a>
              )}
              {!fest.submissionDeadlinePassed && (
                <button
                  onClick={onSubmitClick}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-bold text-white bg-linear-to-r from-emerald-600 to-teal-500 hover:brightness-110 transition-all duration-200 shadow-lg shadow-emerald-900/40 cursor-pointer"
                >
                  <IconSend /> {t.hero.submitNow}
                </button>
              )}
              {user?.role !== "organizer" && (
                <button
                  onClick={toggleSaved}
                  className={`inline-flex items-center justify-center gap-2 h-10 px-4 rounded-full text-sm font-semibold border transition-all duration-200 cursor-pointer ${isSaved
                    ? "text-white bg-white/25 border-white/40"
                    : "text-slate-200 bg-white/10 hover:bg-white/20 border-white/20"
                    }`}
                  title={isSaved ? t.hero.removeFromSaved : t.hero.saveFestival}
                  aria-label={isSaved ? t.hero.removeFromSaved : t.hero.saveFestival}
                >
                  <IconBookmark />
                  <span className="hidden sm:inline">{isSaved ? t.hero.saved : t.hero.save}</span>
                </button>
              )}
              <button
                onClick={handleShare}
                className="inline-flex items-center justify-center w-10 h-10 sm:w-auto sm:px-4 rounded-full text-sm font-semibold text-slate-200 bg-white/10 hover:bg-white/20 border border-white/20 transition-all duration-200 gap-2 cursor-pointer"
                title={t.hero.shareThisFestival}
                aria-label={t.hero.shareThisFestival}
              >
                <IconShare />
                <span className="hidden sm:inline">{t.hero.share}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
    <BuyTicketGateModal open={gateOpen} onClose={() => setGateOpen(false)} />
    </>
  );
}
