"use client";

import { useState } from "react";
import Artwork from "@/components/Artwork";
import Link from "next/link";
import type { Festival } from "@/lib/data";
import { MembershipBadge } from "@/components/MembershipBadge";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalCheckout";

function IconPin() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
    </svg>
  );
}

function IconCalendar() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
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

function IconCheck() {
  return (
    <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <polyline points="20 6 9 17 4 12" />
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
    <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </svg>
  );
}

export default function CheckoutHero({
  fest,
  compact = false,
}: {
  fest: Festival;
  compact?: boolean;
}) {
  const t = usePageDict(pageDictionaries);
  const [isCopied, setIsCopied] = useState(false);

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/festivals/${fest.slug ?? String(fest.id)}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: fest.name,
          text: `Check out ${fest.name} on BoxOfficeZone!`,
          url: shareUrl,
        });
      } catch (err) {
        console.error(err);
      }
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
      } catch (err) {
        console.error(err);
      }
    }
  };

  return (
    <div
      className="relative w-full overflow-hidden transition-all duration-700 flex flex-col justify-end"
      style={{ minHeight: compact ? 160 : 284 }}
    >
      {/* Banner */}
      <div
        className="absolute inset-0 bg-center bg-cover transition-transform duration-700"
        style={{
          backgroundImage: `url(${fest.image})`,
          transform: compact ? "scale(1.04)" : "scale(1.07)",
        }}
      />
      {/* Overlays */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#070816]/60 via-[#070816]/75 to-[#060711]" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#060711]/80 via-transparent to-[#060711]/70" />

      {/* Content */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-24 pb-6">
        {/* Breadcrumb - only on full hero */}
        {!compact && (
          <nav className="flex items-center gap-1.5 text-xs text-slate-400 mb-5">
            <Link href="/" className="hover:text-white transition-colors">{t.hero.home}</Link>
            <span className="text-slate-600">/</span>
            <Link href="/festivals" className="hover:text-white transition-colors">{t.hero.festivals}</Link>
            <span className="text-slate-600">/</span>
            <Link
              href={`/festivals/${fest.slug ?? String(fest.id)}`}
              className="hover:text-white transition-colors truncate max-w-[140px]"
            >
              {fest.name}
            </Link>
            <span className="text-slate-600">/</span>
            <span className="text-slate-300">{t.hero.checkout}</span>
          </nav>
        )}

        <div className="flex items-end gap-6 min-w-0">
          {/* Logo */}
          <div className="relative shrink-0">
            <div
              className={`rounded-2xl overflow-hidden border border-white/25 shadow-2xl bg-slate-800 transition-all duration-700 ${compact ? "w-11 h-11" : "w-20 h-20 md:w-28 md:h-28"
                }`}
            >
              <Artwork
                src={fest.logo}
                fallback={fest.image}
                loading="eager"
                alt={`${fest.name} logo`}
                className="w-full h-full object-cover"
              />
            </div>
            {fest.isVerified && !compact && (
              <span className="absolute -bottom-2 -right-2 inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold bg-emerald-500 text-white shadow-lg">
                <IconCheck /> {t.hero.verified}
              </span>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            {!compact && (
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-primary/20 text-blue-300 border border-primary/30 uppercase tracking-wider">
                  {fest.eventTypes.join(" • ")}
                </span>


                {fest.membership && (
                  <MembershipBadge membership={fest.membership} size="lg" />
                )}

                {fest.isSponsored && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-linear-to-r from-[#8a6110] via-[#b8860b] to-[#e0b84d] text-white shadow-sm">
                    <IconStar /> {t.hero.sponsored}
                  </span>
                )}
              </div>
            )}
            <h1
              className={`font-serif font-bold text-white leading-tight transition-all duration-700 truncate ${compact ? "text-base" : "text-3xl md:text-4xl lg:text-4xl mb-1.5"
                }`}
            >
              {fest.name}
            </h1>
            {!compact && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                <span className="flex items-center gap-1.5">
                  <IconPin />
                  {fest.location}
                </span>
                <span className="text-slate-600">•</span>
                <span className="flex items-center gap-1.5">
                  <IconCalendar />
                  {fest.eventDate}
                </span>
              </div>
            )}

            {!compact && (
              <div className="mt-2.5 flex items-center gap-3">
                <Link
                  href={`/festivals/${fest.slug ?? String(fest.id)}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-white/15 transition-all duration-200 shrink-0 select-none cursor-pointer"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.644M12 5.25c4.783 0 8.84 2.87 10.038 7.038a1.015 1.015 0 010 .644c-1.198 4.168-5.255 7.038-10.038 7.038A10.007 10.007 0 012.036 12.322a1.012 1.012 0 010-.644M12 15a3 3 0 100-6 3 3 0 000 6z" />
                  </svg>
                  {t.hero.viewFestival}
                </Link>

                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold text-white bg-white/10 hover:bg-white/20 border border-white/15 transition-all duration-200 shrink-0 select-none cursor-pointer"
                >
                  {isCopied ? (
                    <>
                      <svg className="w-3.5 h-3.5 stroke-[3]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      {t.hero.copied}
                    </>
                  ) : (
                    <>
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
                        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                      </svg>
                      {t.hero.share}
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

