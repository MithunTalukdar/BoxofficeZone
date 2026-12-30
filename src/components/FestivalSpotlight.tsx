"use client";

import { useBuyTicketGuard, BuyTicketGateModal } from "@/components/BuyTicketGateModal";

import Artwork from "@/components/Artwork";
import { useEffect, useState } from "react";
import Link from "next/link";
import type { Festival } from "@/lib/data";
import { MembershipBadge } from "@/components/MembershipBadge";
import { useLanguage } from "@/context/LanguageContext";

function IconPlay() {
  return (
    <svg className="w-6 h-6 ml-0.5" fill="black" viewBox="0 0 24 24">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}
function IconPin() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
    </svg>
  );
}
function IconTicket() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M2 9a2 2 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a2 2 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v2z" />
    </svg>
  );
}
function IconGlobe() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}
// eventDate is a "Start - End" range (or a single date) from the shared
// mapper — the spotlight card only has room for one date, so show just the
// end date, keeping "Last Deadline" and "Festival Dates" on a single line.
function lastEventDate(eventDate: string) {
  const parts = eventDate.split(" - ");
  return parts[parts.length - 1];
}

function IconCheck() {
  return (
    <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path d="M20 6 9 17l-5-5" />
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

type SpotlightData = {
  festival: Festival;
  mediaType: "video" | "photo";
  videoUrl: string | null;
  photoUrl: string | null;
  description: string;
  badges: string[];
  awardsCount: number;
  countriesCount: number;
};

// Accepts either a raw YouTube video ID or a full youtube.com/youtu.be URL —
// admin can paste whatever they copied from the address bar.
function toYouTubeEmbedId(url: string): string | null {
  const trimmed = url.trim();
  if (/^[\w-]{6,}$/.test(trimmed) && !trimmed.includes("/")) return trimmed;
  const patterns = [/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{6,})/];
  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m) return m[1];
  }
  return null;
}

export default function FestivalSpotlight() {
  const { t } = useLanguage();
  const { gateOpen, setGateOpen, guardBuyClick } = useBuyTicketGuard();
  const [playing, setPlaying] = useState(false);
  const [data, setData] = useState<SpotlightData | null>(null);

  useEffect(() => {
    fetch("/api/v1/home/spotlight")
      .then((r) => r.json())
      .then((json) => setData(json.data ?? null))
      .catch(() => setData(null));
  }, []);

  if (!data) return null;

  const { festival } = data;
  const isVideo = data.mediaType === "video" && !!data.videoUrl;
  const isUploadedVideo = isVideo && data.videoUrl!.startsWith("data:");
  const embedId = isVideo && !isUploadedVideo ? toYouTubeEmbedId(data.videoUrl!) : null;
  // A video URL that isn't a recognizable YouTube link (and isn't an
  // upload) is treated as a direct playable file link (e.g. an .mp4 URL).
  const directVideoUrl = isVideo && !embedId ? data.videoUrl : null;
  const thumbnail = data.photoUrl || festival.image || festival.logo;

  return (
    <section className="py-16 md:py-20 relative overflow-hidden">
      {/* Ambient spotlight glow behind showcase */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-1/3 w-80 h-80 rounded-full bg-violet-600/18 dark:bg-violet-600/22 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-8 w-80 h-80 rounded-full bg-fuchsia-500/12 dark:bg-cyan-500/14 blur-3xl"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

        {/* Header */}
        <div className="mb-9 md:mb-11 cine-reveal cine-left">
          <div className="section-label cine-kicker mb-3.5">{t("home.spotlight.label")}</div>
          <h2 className="cine-title font-serif text-4xl md:text-5xl lg:text-[3.4rem] font-bold text-slate-900 dark:text-white leading-[1.03]">
            {t("home.spotlight.titleStart")}{" "}
            <span className="relative inline-block">
              <span className="text-gradient">{t("home.spotlight.titleGradient")}</span>
              <span
                aria-hidden="true"
                className="pointer-events-none block h-[2.5px] w-full -mt-0.5 rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 shadow-[0_0_14px_rgba(192,132,252,0.65)]"
              />
            </span>
          </h2>
        </div>

        {/* Unified Futuristic Showcase Shell */}
        <div className="cinema-card-holo glass relative rounded-[28px] p-4 sm:p-5 lg:p-6 border border-slate-200/75 dark:border-violet-400/25 bg-white/65 dark:bg-[#0b0f22]/75 backdrop-blur-xl shadow-[0_28px_80px_-28px_rgba(15,23,42,0.22)] dark:shadow-[0_32px_90px_-24px_rgba(76,29,149,0.52)]">
          {/* Top iridescent hairline */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-violet-500/70 via-50% to-transparent"
          />

          {/* Content grid — stretched flush top-to-bottom */}
          <div className="grid lg:grid-cols-[1.25fr_390px] gap-5 lg:gap-6 items-stretch">

            {/* Video / Photo Stage */}
            <div className="relative rounded-[22px] overflow-hidden min-h-[280px] sm:min-h-[380px] lg:min-h-[460px] h-full bg-slate-950 group border border-violet-400/25 shadow-[0_20px_54px_rgba(4,6,20,0.45)] ring-1 ring-white/10">
              {!playing || (!embedId && !directVideoUrl) ? (
                <>
                  {thumbnail && (
                    <Artwork
                      src={thumbnail}
                      alt={festival.name}
                      className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-700"
                    />
                  )}
                  <div className="absolute inset-0 bg-linear-to-t from-[#070918]/90 via-[#070918]/20 to-[#070918]/35" />

                  {/* Top floating pills */}
                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2 z-10 pointer-events-none">
                    <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-slate-950/60 backdrop-blur-md px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-violet-100 shadow-lg">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
                      {t("home.spotlight.label")}
                    </span>
                    <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/55 backdrop-blur-md px-3 py-1 text-[10px] font-semibold text-slate-200">
                      <IconPin />
                      {festival.location}
                    </span>
                  </div>

                  {(embedId || directVideoUrl) && (
                    <button
                      onClick={() => setPlaying(true)}
                      aria-label="Play"
                      className="absolute inset-0 flex items-center justify-center"
                    >
                      <div className="w-18 h-18 rounded-full bg-white/92 backdrop-blur-md flex items-center justify-center shadow-[0_0_46px_rgba(192,132,252,0.55)] group-hover:scale-110 group-hover:bg-red group-hover:text-white transition-all duration-300 text-slate-900 ring-4 ring-white/30 cursor-pointer">
                        <IconPlay />
                      </div>
                    </button>
                  )}

                  {/* Bottom sleek glass bar */}
                  <div className="absolute bottom-4 left-4 right-4 px-5 py-3.5 rounded-2xl bg-[#070918]/72 backdrop-blur-xl border border-white/15 shadow-[0_12px_32px_rgba(0,0,0,0.45)] flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-serif text-xl sm:text-2xl font-bold text-white leading-tight truncate">
                        {festival.name}
                      </p>
                      <p className="text-slate-300/85 text-xs mt-0.5 truncate">
                        {festival.yearsRunning} Years · {festival.location}
                      </p>
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-[0.18em] px-3 py-1.5 rounded-full bg-gradient-to-r from-violet-500/30 to-cyan-500/25 text-violet-100 border border-violet-300/35 shrink-0 shadow-[0_0_16px_rgba(139,92,246,0.28)]">
                      Spotlight
                    </span>
                  </div>
                </>
              ) : embedId ? (
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${embedId}?autoplay=1&rel=0&modestbranding=1`}
                  allow="autoplay; fullscreen"
                  allowFullScreen
                  className="w-full h-full border-0"
                  title={festival.name}
                />
              ) : (
                <video
                  src={directVideoUrl!}
                  controls
                  autoPlay
                  poster={thumbnail || undefined}
                  className="w-full h-full object-cover"
                />
              )}
            </div>

            {/* Info panel */}
            <div className="relative rounded-[22px] border border-slate-200/80 dark:border-white/[0.09] bg-white/80 dark:bg-white/[0.035] backdrop-blur-lg p-6 sm:p-7 flex flex-col justify-between gap-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
              <div className="flex flex-col gap-4">
                {/* Logo + Name */}
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 shrink-0 rounded-2xl border border-slate-200/80 dark:border-white/15 bg-slate-100 dark:bg-slate-900/80 shadow-lg flex items-center justify-center overflow-hidden ring-1 ring-violet-500/20">
                    {festival.logo ? (
                      <Artwork src={festival.logo} alt={`${festival.name} logo`} className="w-full h-full object-cover" />
                    ) : (
                      <svg className="w-7 h-7 text-slate-300 dark:text-slate-600" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                        <rect x="3" y="3" width="18" height="18" rx="2" />
                        <path d="M3 9h18M9 21V9" />
                      </svg>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-serif text-[1.75rem] font-bold text-slate-900 dark:text-white leading-[1.08] tracking-tight">
                      {festival.name}
                    </h3>
                    <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-300/85 text-xs mt-1.5">
                      <IconPin />
                      <span className="truncate">{festival.location} · {festival.yearsRunning} Years</span>
                    </div>
                  </div>
                </div>

                {/* Badges */}
                <div className="flex flex-wrap gap-2">
                  <MembershipBadge membership={festival.membership} size="lg" showStandard />
                  {festival.accrredited && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/35 backdrop-blur-sm">
                      <IconCheck />
                      {t("home.spotlight.academyQualifying")}
                    </span>
                  )}
                  {data.badges.map((b) => (
                    <span key={b} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/35 backdrop-blur-sm">
                      <IconStar />
                      {b}
                    </span>
                  ))}
                </div>

                {/* Tags as sleek frosted micro-pills */}
                {festival.eventTypes.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    {festival.eventTypes.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center rounded-md border border-violet-500/20 dark:border-violet-400/20 bg-violet-500/[0.06] dark:bg-violet-500/10 px-2.5 py-1 text-[10px] font-bold text-violet-700 dark:text-violet-200 uppercase tracking-[0.14em]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Description with subtle gradient left rail matching Hero */}
                <p className="text-slate-600 dark:text-slate-300/90 text-sm leading-relaxed pl-3.5 border-l-2 border-violet-500/45 dark:border-violet-400/50">
                  {data.description}
                </p>
              </div>

              <div className="flex flex-col gap-4 pt-1">
                {/* Dates — frosted timeline card */}
                <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/85 dark:bg-slate-950/55 px-4 py-3.5 flex items-center justify-between gap-2.5">
                  <div className="flex flex-col min-w-0">
                    <span className="text-[9px] uppercase tracking-[0.16em] font-bold text-violet-600 dark:text-fuchsia-300 mb-1">
                      {t("home.spotlight.lastDeadline")}
                    </span>
                    <span className="text-sm sm:text-[15px] font-extrabold text-slate-900 dark:text-white leading-none tabular-nums whitespace-nowrap">
                      {festival.nextDeadline || t("home.spotlight.tba")}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                    <div className="h-[2px] w-7 rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 opacity-85" />
                    <svg className="w-3 h-3 text-cyan-500 dark:text-cyan-300 -ml-1" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path d="M5 12h14m-7-7 7 7-7 7" />
                    </svg>
                  </div>

                  <div className="flex flex-col min-w-0 text-right">
                    <span className="text-[9px] uppercase tracking-[0.16em] font-bold text-slate-500 dark:text-cyan-300/85 mb-1">
                      {t("home.spotlight.festivalDates")}
                    </span>
                    <span className="text-sm sm:text-[15px] font-extrabold text-slate-900 dark:text-white leading-none tabular-nums whitespace-nowrap">
                      {festival.eventDate ? lastEventDate(festival.eventDate) : t("home.spotlight.tba")}
                    </span>
                  </div>
                </div>

                {/* Awards & Countries stat chips */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-slate-200/75 dark:border-white/[0.08] bg-white/70 dark:bg-white/[0.03] px-3.5 py-2.5 flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-amber-500/12 border border-amber-500/25 flex items-center justify-center text-amber-500 shrink-0">
                      <IconStar />
                    </span>
                    <div className="leading-tight min-w-0">
                      <span className="block text-sm font-black text-slate-900 dark:text-white tabular-nums">{data.awardsCount}</span>
                      <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate">{t("home.spotlight.awards")}</span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200/75 dark:border-white/[0.08] bg-white/70 dark:bg-white/[0.03] px-3.5 py-2.5 flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-cyan-500/12 border border-cyan-500/25 flex items-center justify-center text-cyan-600 dark:text-cyan-300 shrink-0">
                      <IconGlobe />
                    </span>
                    <div className="leading-tight min-w-0">
                      <span className="block text-sm font-black text-slate-900 dark:text-white tabular-nums">{data.countriesCount}</span>
                      <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate">{t("home.spotlight.countries")}</span>
                    </div>
                  </div>
                </div>

                {/* Action buttons — clear primary vs secondary hierarchy */}
                <div className="grid grid-cols-2 gap-2.5">
                  {festival.hasTickets ? (
                    <Link
                      onClick={guardBuyClick}
                      href={`/festivals/checkout?slug=${festival.slug}`}
                      className="btn-red px-4 py-3 text-sm inline-flex items-center justify-center gap-2 shadow-[0_10px_28px_rgba(124,58,237,0.42)] hover:shadow-[0_12px_34px_rgba(192,38,211,0.5)]"
                    >
                      <IconTicket />
                      {t("home.spotlight.buyTicket")}
                    </Link>
                  ) : null}
                  {!festival.submissionDeadlinePassed ? (
                    <Link
                      href={`/festivals/${festival.slug}?submit=1`}
                      className={`${festival.hasTickets ? "border border-violet-500/40 dark:border-cyan-400/35 bg-violet-500/[0.07] dark:bg-white/[0.06] text-slate-900 dark:text-white hover:border-cyan-400/70 hover:bg-violet-500/12 dark:hover:bg-white/[0.1] hover:shadow-[0_8px_24px_rgba(34,211,238,0.2)] rounded-full font-semibold transition-all duration-200 backdrop-blur-md" : "btn-red"} px-4 py-3 text-sm inline-flex items-center justify-center gap-2`}
                    >
                      <svg className="w-4 h-4 text-violet-600 dark:text-cyan-300" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14m-6-6 6 6-6 6" />
                      </svg>
                      {t("home.spotlight.submitNow")}
                    </Link>
                  ) : null}
                  {!festival.hasTickets && (
                    <Link
                      href={`/festivals/${festival.slug}`}
                      className={`${!festival.hasTickets && festival.submissionDeadlinePassed ? "col-span-2 " : ""}btn-ghost flex items-center justify-center gap-2 px-4 py-3 text-sm`}
                    >
                      <IconGlobe />
                      {t("home.spotlight.viewFestival")}
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <BuyTicketGateModal open={gateOpen} onClose={() => setGateOpen(false)} />
    </section>
  );
}
