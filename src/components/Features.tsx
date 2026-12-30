"use client";

import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";

const FEATURE_CARDS = [
  {
    num: "01",
    titleKey: "home.features.card1Title",
    bodyKey: "home.features.card1Body",
    accent: "from-violet-500/20 via-indigo-500/10 to-transparent",
    ring: "group-hover:border-violet-400/50",
    icon: (
      <svg className="w-5 h-5 text-accent" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.35-4.35" />
      </svg>
    ),
  },
  {
    num: "02",
    titleKey: "home.features.card2Title",
    bodyKey: "home.features.card2Body",
    accent: "from-fuchsia-500/20 via-purple-500/10 to-transparent",
    ring: "group-hover:border-fuchsia-400/50",
    icon: (
      <svg className="w-5 h-5 text-accent" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
      </svg>
    ),
  },
  {
    num: "03",
    titleKey: "home.features.card3Title",
    bodyKey: "home.features.card3Body",
    accent: "from-emerald-500/20 via-teal-500/10 to-transparent",
    ring: "group-hover:border-emerald-400/50",
    icon: (
      <svg className="w-5 h-5 text-accent" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path d="M8.56 2.9A7 7 0 1 1 2.9 8.56" />
        <path d="M2 2l20 20" />
      </svg>
    ),
  },
  {
    num: "04",
    titleKey: "home.features.card4Title",
    bodyKey: "home.features.card4Body",
    accent: "from-sky-500/20 via-blue-500/10 to-transparent",
    ring: "group-hover:border-sky-400/50",
    icon: (
      <svg className="w-5 h-5 text-accent" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    num: "05",
    titleKey: "home.features.card5Title",
    bodyKey: "home.features.card5Body",
    accent: "from-amber-500/20 via-orange-500/10 to-transparent",
    ring: "group-hover:border-amber-400/50",
    icon: (
      <svg className="w-5 h-5 text-accent" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <rect x="2" y="3" width="20" height="14" rx="2" />
        <path d="m8 21 4-4 4 4" />
        <path d="M12 17v4" />
      </svg>
    ),
  },
] as const;

export default function Features() {
  const { t } = useLanguage();

  return (
    <section id="features" className="relative py-24 overflow-hidden">
      <div className="orb w-125 h-125 bg-red top-0 -right-50 opacity-[0.07]" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <div className="text-center mb-16 cine-reveal">
          <div className="section-label cine-kicker mb-5 justify-center mx-auto">
            {t("home.features.label")}
          </div>
          <h2 className="cine-title font-serif text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-5">
            {t("home.features.titleLine1")}
            <br />
            <span className="text-gradient">{t("home.features.titleLine2")}</span>
          </h2>
          <p className="cine-sub text-slate-600 dark:text-slate-300 max-w-2xl mx-auto text-base leading-relaxed">
            {t("home.features.subtitle")}
          </p>
        </div>

        {/* Futuristic Glass Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURE_CARDS.map((card, i) => (
            <div
              key={card.num}
              className={`cinema-card-holo glass rounded-3xl p-8 reveal group relative overflow-hidden transition-all duration-300 ${card.ring}`}
              style={{ transitionDelay: `${0.05 * (i + 1)}s` }}
            >
              <div className={`pointer-events-none absolute inset-0 bg-linear-to-br ${card.accent} opacity-0 group-hover:opacity-100 transition-opacity duration-400`} />
              <span aria-hidden className="pointer-events-none select-none absolute -top-2 right-5 font-mono text-7xl font-black tracking-tighter text-slate-900/[0.04] dark:text-white/[0.04] group-hover:text-violet-500/10 transition-colors">
                {card.num}
              </span>
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-linear-to-br from-primary/20 to-accent/10 border border-primary/25 shadow-[0_8px_20px_rgba(124,58,237,0.16)] flex items-center justify-center group-hover:scale-105 group-hover:border-accent/50 transition-all duration-300">
                    {card.icon}
                  </div>
                  <span className="font-mono text-xs font-bold tracking-widest text-slate-400 dark:text-slate-500 group-hover:text-accent transition-colors">
                    {card.num}
                  </span>
                </div>
                <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-3 group-hover:text-accent transition-colors">
                  {t(card.titleKey)}
                </h3>
                <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
                  {t(card.bodyKey)}
                </p>
              </div>
            </div>
          ))}

          {/* Card 6 — Highlight CTA */}
          <div
            className="glass-red rounded-3xl p-8 card-hover reveal relative overflow-hidden group border-accent/30"
            style={{ transitionDelay: "0.3s" }}
          >
            <div className="absolute -right-12 -top-12 w-40 h-40 rounded-full bg-accent/25 blur-2xl pointer-events-none group-hover:bg-accent/35 transition-colors" />
            <span aria-hidden className="pointer-events-none select-none absolute -top-2 right-5 font-mono text-7xl font-black tracking-tighter text-violet-500/[0.08]">
              06
            </span>
            <div className="relative z-10 flex flex-col h-full">
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 rounded-xl bg-linear-to-br from-brand to-accent-end flex items-center justify-center shadow-lg shadow-primary/30 group-hover:scale-105 transition-transform">
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                </div>
                <span className="font-mono text-xs font-bold tracking-widest text-accent">06</span>
              </div>
              <h3 className="text-slate-900 dark:text-white font-bold text-lg mb-3">
                {t("home.features.card6Title")}
              </h3>
              <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed mb-6">
                {t("home.features.card6Body")}
              </p>
              <div className="mt-auto">
                <Link
                  href="/how-it-works"
                  className="btn-red relative inline-flex items-center gap-2 px-5 py-2.5 text-xs"
                >
                  {t("home.features.howItWorks")}
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path d="M5 12h14m-7-7 7 7-7 7" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
