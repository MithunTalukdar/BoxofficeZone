"use client";

import Artwork from "@/components/Artwork";
import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { motion, AnimatePresence } from "framer-motion";
import { Testimonial, showCategoryBar, resolveTestimonialQuote } from "@/lib/testimonials";
import { usePageDict, useLanguage } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/testimonials";

// Custom SVG Icons (to strictly avoid any emojis)
const StarIcon = ({ className = "w-4 h-4 text-amber-400" }) => (
  <svg className={className} fill="currentColor" viewBox="0 0 20 20">
    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
  </svg>
);

const TrophyIcon = ({ className = "w-4 h-4 text-red" }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 15a3 3 0 100-6 3 3 0 000 6z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25c0-1.657-1.343-3-3-3H6.75m12.75 3v5.197m0-5.197a3 3 0 00-3-3h-1.5m3 3a3 3 0 00-3 3v2.857M6.75 8.25c0-1.657 1.343-3 3-3H12m-5.25 3v5.197m0-5.197a3 3 0 013-3h1.5m-4.5 3a3 3 0 013 3v2.857m-3 0h7.5m-6 3h4.5M12 18.75v-1.5" />
  </svg>
);

const CameraIcon = ({ className = "w-4 h-4 text-red" }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 47.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
  </svg>
);

const PenIcon = ({ className = "w-4 h-4 text-red" }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
  </svg>
);

const ClapperIcon = ({ className = "w-4 h-4 text-red" }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 01-1.125-1.125V10.5h19.5v7.875c0 .621-.504 1.125-1.125 1.125m-17.25 0h17.25M3.375 6h17.25m-17.25 0a1.125 1.125 0 00-1.125 1.125V10.5h19.5V7.125c0-.621-.504-1.125-1.125-1.125m-17.25 0h17.25M6 6v4.5m4-4.5v4.5m4-4.5v4.5m4-4.5v4.5" />
  </svg>
);

const StarOutlineIcon = ({ className = "w-5 h-5 text-red" }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499c.15-.461.84-.461.99 0l3.01 9.25a1 1 0 00.95.69h9.716c.462 0 .653.593.28.878l-7.857 5.71a1 1 0 00-.364 1.118l3.01 9.25c.15.462-.38.853-.762.578L12 24.567l-7.857 5.707c-.38.275-.913-.116-.762-.578l3.01-9.25a1 1 0 00-.364-1.118L.175 14.317c-.373-.285-.182-.878.28-.878h9.716a1 1 0 00.95-.69l3.01-9.25z" />
  </svg>
);

const DocumentIcon = ({ className = "w-4 h-4 text-red" }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
  </svg>
);

const GlobeIcon = ({ className = "w-4 h-4 text-red" }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-.778.099-1.533.284-2.253" />
  </svg>
);

export default function TestimonialsPageClient({ testimonials: testimonialsData }: { testimonials: Testimonial[] }) {
  const t = usePageDict(pageDictionaries);
  const { locale } = useLanguage();
  const [filter, setFilter] = useState<"all" | "filmmaker" | "screenwriter" | "organizer">("all");

  const filteredTestimonials = testimonialsData.filter((item) => {
    if (filter === "all") return true;
    return item.category === filter;
  });

  const getIcon = (type: string) => {
    switch (type) {
      case "trophy":
        return <TrophyIcon className="w-4 h-4 text-red shrink-0" />;
      case "camera":
        return <CameraIcon className="w-4 h-4 text-red shrink-0" />;
      case "pen":
        return <PenIcon className="w-4 h-4 text-red shrink-0" />;
      case "clapper":
        return <ClapperIcon className="w-4 h-4 text-red shrink-0" />;
      case "document":
        return <DocumentIcon className="w-4 h-4 text-red shrink-0" />;
      case "globe":
        return <GlobeIcon className="w-4 h-4 text-red shrink-0" />;
      default:
        return <TrophyIcon className="w-4 h-4 text-red shrink-0" />;
    }
  };

  return (
    <>
      <Navbar />

      <main className="editorial relative min-h-screen bg-white dark:bg-black transition-colors duration-300 overflow-hidden pb-24">

        {/* Glow orbs matching homepage */}
        <div className="orb w-120 h-120 bg-red -top-25 -left-50 opacity-10 pointer-events-none" />
        <div className="orb w-100 h-100 bg-red bottom-25 -right-25 opacity-[0.04] pointer-events-none" style={{ animationDelay: "-6s" }} />

        {/* Hero Banner */}
        <section className="relative pt-32 pb-16 max-w-7xl mx-auto px-6 lg:px-8 text-center">
          <div className="section-label mb-4 justify-center mx-auto">
            {t.hero.label}
          </div>
          <h1 className="font-serif text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-6">
            {t.hero.headingPrefix} <span className="text-gradient">{t.hero.headingHighlight}</span>
          </h1>
          <p className="text-slate-600 dark:text-slate-400 text-lg max-w-3xl mx-auto leading-relaxed">
            {t.hero.description}
          </p>
        </section>

        {/* Global satisfaction stat strip (strictly rounded-lg) */}
        <section className="max-w-4xl mx-auto px-6 mb-16">
          <div className="glass rounded-lg p-6 flex flex-col md:flex-row items-center justify-between gap-6 border border-slate-200/50 dark:border-slate-800/40 relative overflow-hidden">
            <div className="absolute inset-0 bg-linear-to-r from-red/5 to-transparent pointer-events-none" />
            <div className="relative z-10 flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-red/10 flex items-center justify-center shrink-0">
                <StarOutlineIcon className="w-6 h-6 text-red" />
              </div>
              <div>
                <div className="text-slate-900 dark:text-white font-bold text-lg">
                  {t.stats.satisfactionTitle}
                </div>
                <div className="text-slate-500 dark:text-slate-400 text-xs">
                  {t.stats.satisfactionSubtitle}
                </div>
              </div>
            </div>
            <div className="relative z-10 flex gap-6 shrink-0 text-center md:text-left">
              <div>
                <div className="text-2xl font-serif font-bold text-gradient">{t.stats.activeEventsValue}</div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mt-0.5">{t.stats.activeEventsLabel}</div>
              </div>
              <div className="w-px bg-slate-200 dark:bg-slate-800 self-stretch" />
              <div>
                <div className="text-2xl font-serif font-bold text-gradient">{t.stats.awardBodiesValue}</div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mt-0.5">{t.stats.awardBodiesLabel}</div>
              </div>
            </div>
          </div>
        </section>

        {/* Filter Navigation */}
        {showCategoryBar && (
          <section className="max-w-7xl mx-auto px-6 mb-12 flex justify-center">
            <div className="flex flex-wrap gap-2 p-1 bg-slate-100/80 dark:bg-slate-900/50 backdrop-blur-md rounded-lg border border-slate-200/30 dark:border-slate-800/30">
              {[
                { id: "all", label: t.filters.all },
                { id: "filmmaker", label: t.filters.filmmaker },
                { id: "screenwriter", label: t.filters.screenwriter },
                { id: "organizer", label: t.filters.organizer },
              ].map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setFilter(tab.id as typeof filter)}
                    className={`px-4 py-2 text-xs font-bold rounded-lg transition-all duration-200 ${active
                      ? "bg-red text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                      }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Testimonials Grid (strictly rounded-lg, premium custom hover highlights) */}
        <section className="max-w-7xl mx-auto px-6">
          <motion.div
            layout
            className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            <AnimatePresence mode="popLayout">
              {filteredTestimonials.map((item) => {
                const isFeatured = item.featured;
                return (
                  <motion.div
                    layout
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.3 }}
                    key={item.id}
                    className={`relative rounded-lg p-8 flex flex-col justify-between border transition-all duration-300 select-none ${isFeatured
                      ? "md:col-span-2 glass-red border-red/20 shadow-md shadow-red/5 hover:border-red/40 hover:shadow-lg hover:shadow-red/10"
                      : "glass border-slate-200/60 dark:border-slate-800/60 hover:border-red/40 dark:hover:border-red/40 hover:shadow-lg hover:shadow-red/5"
                      }`}
                  >
                    {isFeatured && (
                      <div className="absolute top-0 right-0 w-40 h-40 bg-red/5 rounded-full -translate-y-20 translate-x-20 pointer-events-none" />
                    )}

                    <div>
                      {/* Rating & Profile Row */}
                      <div className="flex items-start gap-4 mb-6">
                        <div className="relative shrink-0">
                          <Artwork
                            src={item.image}
                            alt={item.name}
                            className={`w-12 h-12 rounded-lg object-cover border ${isFeatured ? "border-red/30" : "border-slate-200 dark:border-slate-800"
                              }`}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-slate-900 dark:text-white font-bold text-sm truncate">
                            {item.name}
                          </div>
                          <div className={`text-xs ${isFeatured ? "text-red font-semibold" : "text-slate-500"} truncate`}>
                            {item.role}
                          </div>
                          <div className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
                            {item.location}
                          </div>
                        </div>
                      </div>

                      {/* Stars */}
                      {item.rating && (
                        <div className="flex gap-0.5 mb-4">
                          {Array.from({ length: item.rating }).map((_, i) => (
                            <StarIcon key={i} />
                          ))}
                        </div>
                      )}

                      {/* Blockquote Quote */}
                      <blockquote className={`italic leading-relaxed mb-6 font-medium ${isFeatured
                        ? "text-slate-800 dark:text-slate-200 text-lg"
                        : "text-slate-600 dark:text-slate-400 text-sm"
                        }`}>
                        &quot;{resolveTestimonialQuote(item, locale)}&quot;
                      </blockquote>
                    </div>

                    {/* Metadata Accolade Footer (Strictly Emojiless - using Micro SVG Icons) */}
                    <div className="mt-auto pt-4 border-t border-slate-100 dark:border-slate-900 flex items-center gap-2">
                      {getIcon(item.iconType)}
                      <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                        {item.targetLabel}:
                      </span>
                      <span className={`text-xs font-semibold ${isFeatured ? "text-red" : "text-slate-700 dark:text-slate-300"}`}>
                        {item.targetValue}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        </section>

      </main>

      <Footer />
    </>
  );
}
