"use client";

import { useBuyTicketGuard, BuyTicketGateModal } from "@/components/BuyTicketGateModal";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import Artwork from "@/components/Artwork";
import { MembershipBadge } from "@/components/MembershipBadge";
import type { FestivalCardData } from "@/lib/festival-mapper";
import { useLanguage } from "@/context/LanguageContext";

function balancedColsClass(count: number): string {
  if (count > 0 && count % 5 === 0) return "lg:grid-cols-5";
  if (count > 0 && count % 6 === 0) return "lg:grid-cols-6";
  if (count > 0 && count % 4 === 0) return "lg:grid-cols-4";
  return "lg:grid-cols-5";
}

function badgeTone(badge: string): string {
  const upper = badge.toUpperCase();
  if (upper.includes("OPEN")) return "bg-emerald-500/25 border-emerald-300/50 text-emerald-100";
  if (upper.includes("NEW")) return "bg-cyan-500/25 border-cyan-300/50 text-cyan-100";
  if (upper.includes("SOON")) return "bg-amber-500/25 border-amber-300/50 text-amber-100";
  if (upper.includes("CLOSED")) return "bg-slate-800/75 border-slate-500/40 text-slate-200";
  return "bg-violet-500/25 border-violet-300/45 text-violet-100";
}

export default function FestivalLogos({ festivals }: { festivals: FestivalCardData[] }) {
  const { t } = useLanguage();
  const { gateOpen, setGateOpen, guardBuyClick } = useBuyTicketGuard();

  if (!festivals.length) return null;

  return (
    <section className="py-16 md:py-20 bg-transparent relative overflow-hidden z-10">
      {/* Ambient background glow orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-1/4 w-80 h-80 rounded-full bg-violet-600/15 dark:bg-violet-600/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-10 w-80 h-80 rounded-full bg-cyan-500/12 dark:bg-cyan-500/15 blur-3xl"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Centered Header */}
        <div className="text-center mb-9 md:mb-11 cine-reveal flex flex-col items-center gap-3">
          <div className="cine-kicker inline-flex items-center gap-2 rounded-full border border-violet-500/25 dark:border-violet-300/25 bg-violet-500/[0.07] dark:bg-violet-500/12 backdrop-blur-md px-3.5 py-1 shadow-[0_6px_20px_rgba(124,58,237,0.14)]">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" aria-hidden="true" />
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-violet-700 dark:text-violet-100">
              {t("home.showcase.label")}
            </span>
          </div>
          <h2 className="cine-title font-serif text-3xl sm:text-4xl md:text-5xl font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
            {t("nav.festivals")}
          </h2>
          <div className="cine-bar h-[2px] w-20 rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 shadow-[0_0_12px_rgba(192,132,252,0.6)]" />
        </div>

        {/* Unified Obsidian / Frosted Glass Gallery Shell */}
        <div className="cinema-card-holo glass relative rounded-[28px] p-4 sm:p-6 border border-slate-200/75 dark:border-violet-400/22 bg-white/60 dark:bg-[#0b0f22]/72 backdrop-blur-xl shadow-[0_24px_70px_-28px_rgba(15,23,42,0.2)] dark:shadow-[0_28px_80px_-24px_rgba(76,29,149,0.45)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-violet-500/65 via-50% to-transparent"
          />

          <div className={`grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 ${balancedColsClass(festivals.length)} gap-3.5 sm:gap-4`}>
            {festivals.map((fest, i) => {
              const artworkSrc = fest.logo || fest.image;
              return (
                <Link
                  key={fest.id ?? i}
                  href={
                    fest.hasTickets
                      ? "/festivals/checkout?slug=" + encodeURIComponent(fest.slug ?? fest.id)
                      : "/festivals/" + (fest.slug ?? fest.id)
                  }
                  onClick={fest.hasTickets ? guardBuyClick : undefined}
                  className="group relative aspect-[4/4.35] rounded-2xl overflow-hidden cursor-pointer block border border-slate-200/75 dark:border-white/[0.1] bg-slate-900 shadow-[0_10px_28px_-12px_rgba(2,6,23,0.45)] transition-all duration-300 hover:-translate-y-1 hover:border-violet-400/70 hover:shadow-[0_18px_42px_-12px_rgba(124,58,237,0.52),0_0_0_1px_rgba(56,189,248,0.2)]"
                >
                  {artworkSrc ? (
                    <Artwork
                      src={artworkSrc}
                      fallback={fest.image}
                      alt={fest.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-3xl font-serif font-bold text-slate-300 bg-gradient-to-br from-slate-800 via-indigo-950 to-slate-950">
                      {fest.name[0]?.toUpperCase() ?? "?"}
                    </div>
                  )}

                  {/* Rich cinematic vignette */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050713]/95 via-[#050713]/28 to-[#050713]/35" />

                  {/* Top floating pills */}
                  <div className="pointer-events-none absolute top-2 left-2 right-2 sm:top-2.5 sm:left-2.5 sm:right-2.5 flex items-center justify-between gap-1 z-10">
                    <div className="scale-[0.76] sm:scale-[0.86] origin-left shrink-0">
                      <MembershipBadge membership={fest.membership} size="sm" />
                    </div>
                    {fest.badge && (
                      <span
                        className={`rounded-full border backdrop-blur-md px-1.5 sm:px-2 py-0.5 text-[8px] sm:text-[8.5px] font-black uppercase tracking-[0.1em] sm:tracking-[0.12em] leading-none shrink-0 ${badgeTone(fest.badge)}`}
                      >
                        {fest.badge}
                      </span>
                    )}
                  </div>

                  {/* Always-visible frosted bottom caption */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 text-left transition-all duration-300 group-hover:opacity-0 group-hover:translate-y-2">
                    <p className="font-serif text-[15px] sm:text-base font-bold text-white leading-tight line-clamp-1 drop-shadow-sm">
                      {fest.name}
                    </p>
                    {fest.location && (
                      <p className="mt-0.5 flex items-center gap-1 text-[10.5px] text-slate-300/85 truncate">
                        <MapPin size={10} className="text-violet-300 shrink-0" />
                        <span className="truncate">{fest.location}</span>
                      </p>
                    )}
                  </div>

                  {/* Interactive Hover Overlay */}
                  <div className="absolute inset-0 bg-[#060818]/78 backdrop-blur-[3px] opacity-0 group-focus-visible:opacity-100 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center p-3.5 text-center gap-2.5">
                    <p className="font-serif text-base font-bold text-white leading-tight line-clamp-2">
                      {fest.name}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[11px] font-bold tracking-wide transition-all ${
                        fest.hasTickets
                          ? "bg-gradient-to-r from-violet-600 via-fuchsia-500 to-pink-500 text-white shadow-[0_8px_22px_rgba(168,85,247,0.5)]"
                          : "border border-white/35 bg-white/12 text-white backdrop-blur-md"
                      }`}
                    >
                      {fest.hasTickets ? t("home.showcase.buyTickets") : t("home.logos.viewFestival")}
                      <ArrowRight size={12} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Upgraded Explore CTA */}
        <div className="mt-9 flex justify-center">
          <Link
            href="/festivals"
            className="group inline-flex items-center gap-2.5 rounded-full border border-violet-500/35 dark:border-cyan-400/35 bg-white/75 dark:bg-white/[0.06] backdrop-blur-md px-8 py-3.5 text-sm font-bold text-slate-900 dark:text-white shadow-[0_10px_28px_-10px_rgba(124,58,237,0.28)] hover:-translate-y-0.5 hover:border-violet-500/70 dark:hover:border-cyan-300/75 hover:shadow-[0_14px_34px_-10px_rgba(124,58,237,0.45),0_0_24px_rgba(56,189,248,0.18)] transition-all duration-250"
          >
            <span>{t("home.logos.exploreAll")}</span>
            <ArrowRight size={16} className="text-violet-600 dark:text-cyan-300 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
      <BuyTicketGateModal open={gateOpen} onClose={() => setGateOpen(false)} />
    </section>
  );
}
