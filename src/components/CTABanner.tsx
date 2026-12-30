"use client";

import { openAuthModal } from "@/lib/auth-modal-events";
import { openFeedbackModal } from "@/lib/feedback-client";
import { useLanguage } from "@/context/LanguageContext";

export default function CTABanner() {
  const { t } = useLanguage();

  return (
    <section className="py-14 md:py-16 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="cinema-card-holo glass-red relative rounded-[28px] overflow-hidden border border-slate-200/80 dark:border-violet-400/30 shadow-[0_30px_80px_-24px_rgba(124,58,237,0.22)] dark:shadow-[0_36px_96px_-24px_rgba(109,40,217,0.48)]">
          {/* Background photography */}
          <img
            src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1600&q=80"
            alt="CTA background"
            className="absolute inset-0 w-full h-full object-cover opacity-[0.09] dark:opacity-[0.16] scale-105"
          />
          {/* Rich glass gradient veil */}
          <div
            className="absolute inset-0 bg-linear-to-br from-white/92 via-violet-50/85 to-cyan-50/75 dark:from-[#070a18]/92 dark:via-[#111230]/88 dark:to-[#0c1a30]/88 backdrop-blur-xl"
          />
          {/* Top & bottom iridescent hairlines */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-violet-500/80 via-50% to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 bottom-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent"
          />
          {/* Ambient spotlight orbs */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 -top-24 w-96 h-96 rounded-full bg-violet-500/20 dark:bg-violet-600/30 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -bottom-24 w-96 h-96 rounded-full bg-fuchsia-400/16 dark:bg-cyan-500/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[18%] top-1/2 -translate-y-1/2 w-64 h-64 rounded-full bg-fuchsia-500/15 blur-3xl"
          />

          <div className="relative z-10 py-14 px-6 sm:px-10 md:py-16 md:px-14 lg:px-16 flex flex-col md:flex-row items-center justify-between gap-10 lg:gap-14">
            {/* Left editorial headline block */}
            <div className="cine-reveal cine-left flex-1 max-w-2xl text-center md:text-left">
              <div className="cine-kicker inline-flex items-center gap-2.5 rounded-full border border-violet-500/30 dark:border-violet-300/30 bg-violet-500/[0.08] dark:bg-violet-500/15 backdrop-blur-md px-4 py-1.5 mb-5 shadow-[0_6px_24px_rgba(124,58,237,0.16)]">
                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399] animate-pulse" aria-hidden="true" />
                <span className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-violet-700 dark:text-violet-100">
                  {t("home.cta.label")}
                </span>
              </div>

              <h2 className="cine-title font-serif text-4xl sm:text-5xl lg:text-[3.65rem] font-bold text-slate-900 dark:text-white leading-[1.03] tracking-tight mb-5">
                {t("home.cta.titleLine1")}
                <br />
                <span className="relative inline-block">
                  <span className="text-gradient">{t("home.cta.titleLine2")}</span>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none block h-[2.5px] w-full mt-0.5 rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 shadow-[0_0_16px_rgba(192,132,252,0.7)]"
                  />
                </span>
              </h2>

              <p className="cine-sub text-slate-600 dark:text-slate-300/95 text-base sm:text-[17px] max-w-lg leading-relaxed mx-auto md:mx-0 md:pl-4 md:border-l-2 md:border-violet-500/50 dark:md:border-violet-400/55">
                {t("home.cta.subtitle")}
              </p>
            </div>

            {/* Right floating frosted action card */}
            <div
              className="relative flex flex-col gap-3.5 items-center w-full md:w-[340px] lg:w-[360px] shrink-0 reveal rounded-[24px] p-6 sm:p-7 border border-slate-200/80 dark:border-white/15 bg-white/82 dark:bg-slate-950/60 backdrop-blur-xl shadow-[0_24px_60px_-18px_rgba(15,23,42,0.2)] dark:shadow-[0_24px_64px_-16px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.12)]"
              style={{ transitionDelay: "0.18s" }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-fuchsia-400/70 to-transparent"
              />

              <button
                type="button"
                onClick={() => openAuthModal({ mode: "signup", role: "creator" })}
                className="btn-red stage-cta-primary px-6 py-3.5 text-[15px] font-bold w-full inline-flex items-center justify-center gap-2 transition-transform hover:-translate-y-0.5"
              >
                {t("home.cta.joinCreator")}
              </button>

              <button
                type="button"
                onClick={() => openAuthModal({ mode: "signup", role: "organizer" })}
                className="w-full rounded-full border border-violet-500/40 dark:border-cyan-400/40 bg-violet-500/[0.06] dark:bg-white/[0.06] backdrop-blur-md px-6 py-3.5 text-[15px] font-semibold text-slate-900 dark:text-white hover:border-cyan-400/80 hover:bg-violet-500/12 dark:hover:bg-white/[0.11] hover:shadow-[0_10px_28px_rgba(34,211,238,0.22)] hover:-translate-y-0.5 transition-all duration-200"
              >
                {t("home.cta.joinOrganizer")}
              </button>

              <div className="w-full h-px bg-gradient-to-r from-transparent via-slate-300/70 dark:via-white/15 to-transparent my-0.5" aria-hidden="true" />

              <button
                type="button"
                onClick={() => openAuthModal({ mode: "login" })}
                className="text-slate-700 dark:text-slate-200 text-sm font-semibold hover:text-violet-600 dark:hover:text-cyan-300 transition-colors"
              >
                {t("home.cta.alreadyHaveAccount")}
              </button>

              <button
                type="button"
                onClick={openFeedbackModal}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 dark:border-white/10 bg-slate-100/70 dark:bg-white/[0.04] px-3.5 py-1.5 text-slate-500 dark:text-slate-300 text-xs font-semibold hover:text-violet-700 dark:hover:text-violet-200 hover:border-violet-400/40 transition-all"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                {t("home.cta.shareFeedback")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
