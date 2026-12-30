"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Artwork from "@/components/Artwork";
import { useBuyTicketGuard, BuyTicketGateModal } from "@/components/BuyTicketGateModal";
import { useLanguage } from "@/context/LanguageContext";
import type { FestivalCardData } from "@/lib/festival-mapper";

// Shared in-memory cache so client-side page transitions reuse the same live
// festival list immediately without spamming /api/v1/festivals on every route.
let cachedReelFestivals: FestivalCardData[] | null = null;
let inflightReelFetch: Promise<FestivalCardData[]> | null = null;

function loadReelFestivals(): Promise<FestivalCardData[]> {
  if (cachedReelFestivals && cachedReelFestivals.length > 0) {
    return Promise.resolve(cachedReelFestivals);
  }
  if (!inflightReelFetch) {
    inflightReelFetch = fetch("/api/v1/festivals")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const list = Array.isArray(json?.data) ? (json.data as FestivalCardData[]) : [];
        if (list.length > 0) cachedReelFestivals = list;
        return list;
      })
      .catch(() => [])
      .finally(() => {
        inflightReelFetch = null;
      });
  }
  return inflightReelFetch;
}

function CinemaReel({ side, variant }: { side: "left" | "right"; variant: "hero" | "footer" }) {
  const isLeft = side === "left";
  const isHero = variant === "hero";
  // Unique SVG gradient IDs so hero + footer reels on Home never collide.
  const gradId = `boz-reel-grad-${variant}-${isLeft ? "l" : "r"}`;
  const rimId = `boz-reel-rim-${variant}-${isLeft ? "l" : "r"}`;
  const holeFill = "#090c1a";

  const wrapperClass = isHero
    ? `relative z-20 shrink-0 select-none flex items-center justify-center w-16 h-16 sm:w-24 sm:h-24 md:w-28 md:h-28 lg:w-36 lg:h-36 ${
        isLeft ? "-mr-5 sm:-mr-6 md:-mr-8" : "-ml-5 sm:-ml-6 md:-ml-8"
      }`
    : `pointer-events-none select-none absolute top-1/2 -translate-y-1/2 z-30 flex items-center justify-center w-14 h-14 sm:w-18 sm:h-18 md:w-22 md:h-22 lg:w-24 lg:h-24 ${
        isLeft ? "left-0 -translate-x-[14%]" : "right-0 translate-x-[14%]"
      }`;

  return (
    <div aria-hidden="true" className={wrapperClass}>
      {/* Ambient reel halo */}
      <div
        className={`absolute inset-[-20%] rounded-full blur-xl opacity-75 pointer-events-none ${
          isLeft
            ? "bg-[radial-gradient(circle,rgba(139,92,246,0.7),rgba(56,189,248,0.38)_52%,transparent_76%)]"
            : "bg-[radial-gradient(circle,rgba(245,190,104,0.7),rgba(203,213,225,0.35)_52%,transparent_76%)]"
        }`}
      />
      {/* Curled film tail emerging behind the reel */}
      <div
        className={`hidden sm:block absolute ${
          isHero ? "bottom-[4%] w-10 md:w-14 h-3 md:h-4" : "bottom-[8%] w-9 md:w-12 h-2.5 md:h-3"
        } rounded-sm border border-white/25 bg-[#121528]/90 shadow-lg ${
          isLeft ? "right-[-10%] rotate-[20deg]" : "left-[-10%] -rotate-[20deg]"
        }`}
        style={{
          backgroundImage:
            "repeating-linear-gradient(90deg, transparent 0 4px, rgba(255,255,255,0.28) 4px 7px, transparent 7px 11px)",
        }}
      />
      <svg
        viewBox="0 0 160 160"
        className={`w-full h-full drop-shadow-[0_12px_26px_rgba(0,0,0,0.68)] ${
          isLeft ? "cinema-reel-left" : "cinema-reel-right"
        }`}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            {isLeft ? (
              <>
                <stop offset="0%" stopColor="#67e8f9" />
                <stop offset="40%" stopColor="#a78bfa" />
                <stop offset="76%" stopColor="#e879f9" />
                <stop offset="100%" stopColor="#38bdf8" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#e2e8f0" />
                <stop offset="38%" stopColor="#fcd34d" />
                <stop offset="72%" stopColor="#d97706" />
                <stop offset="100%" stopColor="#bae6fd" />
              </>
            )}
          </linearGradient>
          <radialGradient id={rimId} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.88" />
            <stop offset="45%" stopColor={isLeft ? "#8b5cf6" : "#d9a05b"} stopOpacity="0.58" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0.96" />
          </radialGradient>
        </defs>

        <circle cx="80" cy="80" r="76" fill={`url(#${gradId})`} stroke="rgba(255,255,255,0.65)" strokeWidth="2" />
        <circle cx="80" cy="80" r="68" fill={`url(#${rimId})`} stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />
        <circle cx="80" cy="80" r="62" fill="none" stroke="rgba(15,23,42,0.55)" strokeWidth="3" />
        <circle cx="80" cy="80" r="57" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />

        {[0, 60, 120, 180, 240, 300].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const cx = 80 + Math.cos(rad) * 41;
          const cy = 80 + Math.sin(rad) * 41;
          return (
            <g key={deg}>
              <circle cx={cx} cy={cy} r="16" fill={holeFill} stroke="rgba(255,255,255,0.48)" strokeWidth="1.5" />
              <circle cx={cx} cy={cy} r="18.5" fill="none" stroke="rgba(15,23,42,0.45)" strokeWidth="1" />
            </g>
          );
        })}

        <circle cx="80" cy="80" r="19" fill={`url(#${gradId})`} stroke="rgba(255,255,255,0.78)" strokeWidth="1.5" />
        <circle cx="80" cy="80" r="7.5" fill={holeFill} stroke="rgba(255,255,255,0.58)" strokeWidth="1.2" />
        {[30, 150, 270].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return (
            <circle
              key={`riv-${deg}`}
              cx={80 + Math.cos(rad) * 13}
              cy={80 + Math.sin(rad) * 13}
              r="1.8"
              fill={holeFill}
            />
          );
        })}
      </svg>
    </div>
  );
}

function LaurelIcon({ flipped = false, compact = false }: { flipped?: boolean; compact?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 28 54"
      className={`${
        compact ? "w-3.5 h-6 sm:w-4 sm:h-7" : "w-4 h-8 sm:w-5 sm:h-10"
      } shrink-0 text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)] ${
        flipped ? "-scale-x-100" : ""
      }`}
      fill="currentColor"
    >
      <path d="M22 49c-7-4-12-11-14-20-1-7 0-14 3-20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <ellipse cx="14" cy="44" rx="4.2" ry="2" transform="rotate(-24 14 44)" />
      <ellipse cx="10" cy="37" rx="4.4" ry="2" transform="rotate(-38 10 37)" />
      <ellipse cx="7.5" cy="29" rx="4.4" ry="2" transform="rotate(-52 7.5 29)" />
      <ellipse cx="7.5" cy="21" rx="4.2" ry="2" transform="rotate(-68 7.5 21)" />
      <ellipse cx="9.5" cy="13" rx="3.8" ry="1.9" transform="rotate(-78 9.5 13)" />
      <ellipse cx="13.5" cy="6.5" rx="3.2" ry="1.6" transform="rotate(-84 13.5 6.5)" />
      <ellipse cx="19" cy="42" rx="3.5" ry="1.7" transform="rotate(26 19 42)" />
      <ellipse cx="14.5" cy="34" rx="3.6" ry="1.7" transform="rotate(14 14.5 34)" />
      <ellipse cx="12.5" cy="25" rx="3.4" ry="1.6" transform="rotate(-4 12.5 25)" />
      <ellipse cx="12.8" cy="17" rx="3.1" ry="1.5" transform="rotate(-16 12.8 17)" />
    </svg>
  );
}

function FilmFrame({
  fest,
  frameType,
  compact,
  buyLabel,
  onBuyClick,
}: {
  fest: FestivalCardData;
  frameType: "laurel" | "still";
  compact: boolean;
  buyLabel: string;
  onBuyClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  const key = encodeURIComponent(fest.slug ?? fest.id);
  const href = fest.hasTickets ? `/festivals/checkout?slug=${key}` : `/festivals/${key}`;
  const shortTitle = fest.name.replace(/\s+\d{4}$/, "");
  const tierLabel =
    fest.membership === "Premium"
      ? "PREMIUM"
      : fest.membership === "Pro"
      ? "PRO"
      : "STANDARD";

  return (
    <Link
      href={href}
      onClick={fest.hasTickets ? onBuyClick : undefined}
      className={`group relative shrink-0 ${
        compact
          ? "w-36 sm:w-44 md:w-52 h-14 sm:h-16 md:h-[74px] rounded-md"
          : "w-40 sm:w-52 md:w-56 h-20 sm:h-28 md:h-30 rounded-lg"
      } overflow-hidden border border-white/25 bg-[#0a0f22] shadow-[inset_0_0_22px_rgba(0,0,0,0.85)] transition-all duration-300 hover:border-amber-300/80 hover:shadow-[0_0_24px_rgba(167,139,250,0.45)] focus-visible:outline-amber-300`}
    >
      {(fest.image || fest.logo) && (
        <Artwork
          src={fest.image || fest.logo}
          alt={fest.name}
          className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
            frameType === "laurel" ? "opacity-30 group-hover:opacity-45" : "opacity-85 group-hover:opacity-100"
          }`}
        />
      )}

      {frameType === "laurel" ? (
        <div
          className={`absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(22,27,54,0.72),rgba(6,9,20,0.95))] flex flex-col items-center justify-center ${
            compact ? "px-2" : "px-3"
          } text-center`}
        >
          <div className={`flex items-center justify-center ${compact ? "gap-1" : "gap-1.5"} w-full`}>
            <LaurelIcon compact={compact} />
            <span
              className={`font-serif ${
                compact ? "text-[9px] sm:text-[10px]" : "text-[11px] sm:text-xs"
              } font-extrabold uppercase tracking-[0.11em] text-amber-100 line-clamp-2 leading-tight drop-shadow`}
            >
              {shortTitle}
            </span>
            <LaurelIcon flipped compact={compact} />
          </div>
          <span
            className={`${
              compact ? "mt-0.5 text-[7.5px]" : "mt-1 text-[9px]"
            } font-bold uppercase tracking-[0.18em] text-violet-200/80 truncate max-w-full`}
          >
            {fest.badge || (compact ? tierLabel : fest.eventDate || tierLabel)}
          </span>
        </div>
      ) : (
        <div
          className={`absolute inset-0 bg-linear-to-t from-black/92 via-black/25 to-black/20 flex flex-col justify-between ${
            compact ? "px-2 py-1.5" : "p-2.5"
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span
              className={`rounded-full ${
                compact ? "px-1.5 py-px text-[7px]" : "px-2 py-0.5 text-[8px]"
              } font-black uppercase tracking-[0.1em] border backdrop-blur-md ${
                fest.membership === "Premium"
                  ? "bg-amber-500/35 text-amber-100 border-amber-300/65"
                  : fest.membership === "Pro"
                  ? "bg-violet-500/40 text-violet-100 border-violet-300/65"
                  : "bg-white/15 text-slate-100 border-white/30"
              }`}
            >
              {tierLabel}
            </span>
            {fest.badge && (
              <span
                className={`rounded-full bg-emerald-500/30 border border-emerald-400/50 ${
                  compact ? "px-1.5 py-px text-[7px]" : "px-1.5 py-0.5 text-[8px]"
                } font-bold uppercase tracking-wider text-emerald-100`}
              >
                {fest.badge}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <p
              className={`${
                compact ? "text-[10px]" : "text-[11px] sm:text-xs"
              } font-bold text-white truncate leading-tight drop-shadow`}
            >
              {fest.name}
            </p>
            <p
              className={`${compact ? "text-[8px]" : "text-[9px]"} text-slate-200/80 truncate leading-tight`}
            >
              {fest.location}
            </p>
          </div>
        </div>
      )}

      {fest.hasTickets && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-slate-950/72 backdrop-blur-[2px] opacity-0 group-focus-visible:opacity-100 group-hover:opacity-100 transition-opacity duration-300">
          <span
            className={`rounded-full border border-violet-300/65 bg-violet-600/90 ${
              compact ? "px-2.5 py-0.5 text-[9px]" : "px-3 py-1 text-[10px]"
            } font-bold uppercase tracking-wider text-white shadow-lg`}
          >
            {buyLabel}
          </span>
        </div>
      )}
    </Link>
  );
}

export default function CinemaFilmstripMarquee({
  festivals: initialFestivals,
  variant = "footer",
}: {
  festivals?: FestivalCardData[];
  variant?: "hero" | "footer";
}) {
  const isHero = variant === "hero";
  const { t } = useLanguage();
  const { gateOpen, setGateOpen, guardBuyClick } = useBuyTicketGuard();
  const [fetchedFestivals, setFetchedFestivals] = useState<FestivalCardData[]>(
    () => cachedReelFestivals ?? [],
  );

  useEffect(() => {
    if (initialFestivals && initialFestivals.length > 0) {
      cachedReelFestivals = initialFestivals;
      return;
    }
    let active = true;
    loadReelFestivals().then((list) => {
      if (active && list.length > 0) setFetchedFestivals(list);
    });
    return () => {
      active = false;
    };
  }, [initialFestivals]);

  const festivals =
    initialFestivals && initialFestivals.length > 0 ? initialFestivals : fetchedFestivals;

  // Strictly real database festivals only — never fabricate titles.
  if (!festivals.length) return null;

  const buyLabel = t("home.showcase.buyTickets");
  const seed = festivals.slice(0, isHero ? 12 : 14);
  const trackItems: FestivalCardData[] = [];
  const minCount = isHero ? 6 : 12;
  while (trackItems.length < minCount) {
    trackItems.push(...seed);
  }
  const halfTrack = trackItems.slice(0, Math.max(minCount, seed.length));

  if (isHero) {
    return (
      <section
        aria-label="Cinema Festival Reel"
        className="cinema-filmstrip-shell relative z-10 py-6 sm:py-9 overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-32 sm:h-40 bg-[radial-gradient(ellipse_55%_100%_at_22%_50%,rgba(124,58,237,0.22),transparent_70%),radial-gradient(ellipse_55%_100%_at_78%_50%,rgba(245,180,88,0.18),transparent_70%)] blur-xl"
        />
        <div className="max-w-[1440px] mx-auto px-2 sm:px-4 lg:px-8 flex items-center justify-center">
          <CinemaReel side="left" variant="hero" />
          <div className="cinema-filmstrip-body-hero relative flex-1 min-w-0 rounded-xl overflow-hidden border-y border-white/25 py-1">
            <div aria-hidden="true" className="cinema-sprocket-rail w-full" />
            <div className="cinema-reel-edge-fade-hero overflow-hidden py-1.5 sm:py-2 bg-[#070a18]/80">
              <div className="cinema-strip-track gap-2 sm:gap-3 px-6 sm:px-8">
                {halfTrack.map((fest, idx) => (
                  <FilmFrame
                    key={`h1-${fest.id}-${idx}`}
                    fest={fest}
                    frameType={idx % 2 === 0 ? "laurel" : "still"}
                    compact={false}
                    buyLabel={buyLabel}
                    onBuyClick={guardBuyClick}
                  />
                ))}
                {halfTrack.map((fest, idx) => (
                  <FilmFrame
                    key={`h2-${fest.id}-${idx}`}
                    fest={fest}
                    frameType={idx % 2 === 0 ? "laurel" : "still"}
                    compact={false}
                    buyLabel={buyLabel}
                    onBuyClick={guardBuyClick}
                  />
                ))}
              </div>
            </div>
            <div aria-hidden="true" className="cinema-sprocket-rail w-full" />
          </div>
          <CinemaReel side="right" variant="hero" />
        </div>
        <BuyTicketGateModal open={gateOpen} onClose={() => setGateOpen(false)} />
      </section>
    );
  }

  return (
    <section
      aria-label="Footer Cinema Festival Reel"
      className="boz-footer-reel cinema-filmstrip-shell relative z-10 w-full mt-12 overflow-x-clip pt-3 pb-0"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-24 bg-[radial-gradient(ellipse_38%_100%_at_8%_50%,rgba(124,58,237,0.28),transparent_72%),radial-gradient(ellipse_38%_100%_at_92%_50%,rgba(245,180,88,0.24),transparent_72%)] blur-xl"
      />
      <div className="relative w-full flex items-center">
        <CinemaReel side="left" variant="footer" />
        <div className="cinema-filmstrip-body relative w-full min-w-0 border-y border-white/25 py-0.5">
          <div aria-hidden="true" className="cinema-sprocket-rail-slim w-full" />
          <div className="cinema-reel-edge-fade overflow-hidden py-1 bg-[#060916]/88">
            <div className="cinema-strip-track gap-2 px-1.5">
              {halfTrack.map((fest, idx) => (
                <FilmFrame
                  key={`f1-${fest.id}-${idx}`}
                  fest={fest}
                  frameType={idx % 2 === 0 ? "laurel" : "still"}
                  compact
                  buyLabel={buyLabel}
                  onBuyClick={guardBuyClick}
                />
              ))}
              {halfTrack.map((fest, idx) => (
                <FilmFrame
                  key={`f2-${fest.id}-${idx}`}
                  fest={fest}
                  frameType={idx % 2 === 0 ? "laurel" : "still"}
                  compact
                  buyLabel={buyLabel}
                  onBuyClick={guardBuyClick}
                />
              ))}
            </div>
          </div>
          <div aria-hidden="true" className="cinema-sprocket-rail-slim w-full" />
        </div>
        <CinemaReel side="right" variant="footer" />
      </div>
      <BuyTicketGateModal open={gateOpen} onClose={() => setGateOpen(false)} />
    </section>
  );
}
