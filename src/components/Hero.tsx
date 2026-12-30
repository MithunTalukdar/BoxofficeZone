"use client";

import { useState } from "react";
import { festivalFilters } from "@/lib/filters";
import Image from "next/image";
import Link from "next/link";
import Artwork from "@/components/Artwork";
import { ArrowRight, ArrowUpRight, AudioLines, CalendarDays, ChevronLeft, ChevronRight, MapPin, Search, Ticket, Plus, LayoutGrid } from "lucide-react";
import { openAuthModal } from "@/lib/auth-modal-events";
import { useUser } from "@/context/UserContext";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalsListing";
import type { FestivalCardData } from "@/lib/festival-mapper";
import { HERO_STAT_DEFAULT_LABEL_KEY, type HeroStatsConfig } from "@/lib/hero-stats";
import { MembershipBadge } from "@/components/MembershipBadge";
import { useLanguage } from "@/context/LanguageContext";

export default function Hero({ featuredFestivals }: { featuredFestivals: FestivalCardData[] }) {
  const copy = usePageDict(pageDictionaries);
  const [index, setIndex] = useState(0);
  const { t } = useLanguage();

  const fest = featuredFestivals[index];
  const move = (offset: number) => setIndex((current) =>
    (current + offset + featuredFestivals.length) % featuredFestivals.length
  );

  return (
    <>
      <section className="stage" aria-label={t("nav.festivals")}>
        <div className="stage-photo">
          <Image src="/stage.webp" alt="" fill preload sizes="(max-width: 760px) min(96vw, 440px), (max-width: 1023px) 42vw, 376px" />
        </div>
        <div className="stage-inner">
          <div className="stage-content">
            <div className="stage-kicker">
              <span className="stage-live-dot" aria-hidden />
              <AudioLines aria-hidden size={17} className="stage-kicker-icon" />
              <span>{t("home.hero.trustBadge")}</span>
            </div>
            <h1>
              <span className="stage-h1-lead">{t("home.hero.titleLine1")}</span>{" "}
              <span className="stage-h1-accent">{t("home.hero.titleLine2")}</span>
              {t("home.hero.titleLine3") && <span className="stage-h1-lead">{t("home.hero.titleLine3")}</span>}
            </h1>
            <p className="stage-subtitle">{t("home.hero.subtitle")}</p>
            <div className="stage-actions">
              <Link href="/festivals" className="btn-red stage-cta-primary">
                <span>{t("home.hero.exploreFestivals")}</span>
                <ArrowRight size={18} />
              </Link>
              <Link href="/tickets" className="stage-secondary">
                <Ticket size={19} className="stage-ticket-icon" />
                <span>{t("home.showcase.buyTickets")}</span>
              </Link>
            </div>
          </div>

          {fest && (
            <div className="stage-picks" role="region" aria-label={t("home.showcase.label")}>
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-violet-100 border border-white/15">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
                  {t("home.showcase.label")}
                </div>
                {featuredFestivals.length > 1 && (
                  <div className="stage-controls">
                    <button type="button" aria-label="Previous festival" onClick={() => move(-1)}><ChevronLeft size={16} /></button>
                    <button type="button" aria-label="Next festival" onClick={() => move(1)}><ChevronRight size={16} /></button>
                  </div>
                )}
              </div>
              <div aria-live="polite" className="min-w-0">
                <Link key={fest.id} className="stage-pick group" href={`/festivals/${fest.slug ?? fest.id}`}>
                  {(fest.image || fest.logo) && (
                    <div className="mb-3.5 relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-slate-950/70 border border-white/20 shadow-[0_14px_38px_rgba(4,6,18,0.55)]">
                      <Artwork
                        src={fest.image || fest.logo}
                        alt={fest.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-linear-to-t from-black/75 via-transparent to-black/20" />
                      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                        <MembershipBadge membership={fest.membership} size="sm" showStandard />
                        {fest.badge && (
                          <span className="rounded-full bg-emerald-500/30 border border-emerald-300/50 backdrop-blur-md px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-emerald-100">
                            {fest.badge}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                  <strong className="group-hover:text-violet-200 transition-colors">
                    <span className="truncate">{fest.name}</span>
                    <ArrowUpRight size={18} />
                  </strong>
                  <span>
                    {fest.location && <span><MapPin size={14} className="text-violet-300" />{fest.location}</span>}
                    {fest.eventDate && <span><CalendarDays size={14} className="text-pink-300" />{fest.eventDate}</span>}
                  </span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="finder-wrap">
        <form action="/festivals" role="search" className="finder">
          <label>
            <Search size={21} />
            <input type="search" name="q" list="festival-picks" aria-label={copy.hero.searchPlaceholder} placeholder={copy.hero.searchPlaceholder.replace(/, [^,]+$/, "...")} />
            <datalist id="festival-picks">
              {featuredFestivals.map((item) => <option key={item.id} value={item.name} />)}
            </datalist>
          </label>
          <label>
            <LayoutGrid size={19} />
            <select name="eventType" aria-label={copy.filterBar.eventType}>
              <option value="">{copy.filterBar.eventType}</option>
              {festivalFilters.EVENT_TYPES.filter(type => type !== "All").map(type => (
                <option key={type} value={type}>
                  {copy.filterOptions.eventTypes[type as keyof typeof copy.filterOptions.eventTypes] ?? type}
                </option>
              ))}
            </select>
          </label>
          <button className="btn-red" type="submit"><Search size={17} /> Search</button>
        </form>
        <a className="host-link" href="#organizers"><Plus size={18} /> {t("nav.beOrganizer")}</a>
      </div>

    </>
  );
}

export function OrganizerBanner({ heroStats }: { heroStats: HeroStatsConfig | null }) {
  const { t } = useLanguage();
  const { user } = useUser();
  const visibleStats = heroStats?.visible ? heroStats.items.filter((i) => i.visible && i.value.trim()) : [];

  return (
    <section className="host-banner" id="organizers" aria-label={t("nav.manageFestivals")}>
      <div>
        <span className="section-label">{t("nav.manageFestivalsDesc")}</span>
        <h2>{t("nav.manageFestivals")}</h2>
        <p>Publish your program, sell tickets and manage check-in. Follow submissions and revenue from your dashboard.</p>
      </div>
      {user ? (
        <a className="btn-red" href={user.role === "organizer" || user.hasOrganizerTeamAccess ? "/organizer-dashboard" : "/account"}>
          {t("nav.dashboard")} <ArrowRight size={18} />
        </a>
      ) : (
        <button type="button" className="btn-red" onClick={() => openAuthModal({ mode: "signup", role: "organizer" })}>
          {t("nav.beOrganizer")} <ArrowRight size={18} />
        </button>
      )}
      {visibleStats.length > 0 && (
        <dl className="stage-stats">
          {visibleStats.map((stat) => (
            <div key={stat.key}>
              <dt>{stat.label.trim() || t(HERO_STAT_DEFAULT_LABEL_KEY[stat.key])}</dt>
              <dd>{stat.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
