"use client";

import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/buyAndSell";

type PromoCardProps = {
  onClickDeals?: () => void;
};

export default function PromoCard({ onClickDeals }: PromoCardProps) {
  const t = usePageDict(pageDictionaries);
  return (
    <div
      onClick={onClickDeals}
      className="cinema-card-holo glass-red relative w-full rounded-3xl border border-accent/30 hover:border-accent/55 shadow-[0_14px_38px_rgba(124,58,237,0.16)] cursor-pointer overflow-hidden group"
    >
      <div className="pointer-events-none absolute -right-12 -top-12 w-44 h-44 rounded-full bg-accent/15 blur-2xl group-hover:bg-accent/25 transition-colors" />
      <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-4 p-6 sm:px-8 sm:py-5">
        <div className="flex-1 min-w-0">
          <div className="text-xs font-black uppercase tracking-[0.35em] text-accent mb-2">
            {t.promoCard.kicker}
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white leading-tight">
            {t.promoCard.heading}
          </h2>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
            {t.promoCard.body}
          </p>
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onClickDeals?.();
          }}
          className="btn-red inline-flex items-center justify-center px-6 py-3 text-sm cursor-pointer shrink-0"
        >
          {t.promoCard.cta}
        </button>
      </div>
    </div>
  );
}
