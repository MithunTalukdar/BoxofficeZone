"use client";

import Link from "next/link";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/eventProspectus";

const ICONS = [
  <svg key="0" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
  </svg>,
  <svg key="1" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
  </svg>,
  <svg key="2" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>,
  <svg key="3" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>,
  <svg key="4" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a2 2 0 01-2.828 0l-4.243-4.243a8 8 0 1111.314 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>,
  <svg key="5" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
  </svg>,
];

export default function EventProspectusClient() {
  const t = usePageDict(pageDictionaries);
  const sections = t.sections.map((s, i) => ({ ...s, icon: ICONS[i] }));

  return (
    <main className="editorial pt-28 pb-24">
      {/* Hero */}
      <section className="px-6 lg:px-8 relative overflow-hidden">
        <div className="orb w-[400px] h-[400px] bg-primary right-[-100px] top-[-100px]" style={{ opacity: 0.15 }} />
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <div className="section-label mb-4 mx-auto">{t.hero.label}</div>
          <h1 className="font-serif text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-4">
            {t.hero.headingLine1}
            <br />
            <span className="text-gradient">{t.hero.headingGradient}</span>
          </h1>
          <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto text-lg">{t.hero.subtitle}</p>
        </div>
      </section>

      {/* Sections grid */}
      <section className="px-6 lg:px-8 mt-16">
        <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {sections.map((s) => (
            <div key={s.title} className="glass rounded-xl p-6 border border-slate-100 dark:border-slate-800/80">
              <div className="w-11 h-11 rounded-lg bg-primary/10 text-accent flex items-center justify-center mb-4">
                {s.icon}
              </div>
              <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white mb-1.5">{s.title}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 lg:px-8 mt-20">
        <div className="max-w-4xl mx-auto rounded-2xl bg-gradient-to-br from-primary/10 via-white to-white dark:from-primary/10 dark:via-slate-900 dark:to-slate-900 border border-primary/15 p-10 text-center">
          <h2 className="font-serif text-2xl md:text-3xl font-bold text-slate-900 dark:text-white mb-3">
            {t.cta.heading}
          </h2>
          <p className="text-slate-500 dark:text-slate-400 mb-6 max-w-xl mx-auto">{t.cta.subtitle}</p>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <a href="/organizer-dashboard?section=manage-festivals" className="btn-red px-8 py-3 text-sm inline-block">
              {t.cta.manageButton}
            </a>
            <Link prefetch={false} href="/festivals" className="text-slate-600 dark:text-slate-400 text-sm hover:text-accent transition-colors">
              {t.cta.browseLink}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
