"use client";

import Link from "next/link";
import type { Festival } from "@/lib/data";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalsListing";

type PromoCardProps = {
  festival: Festival | null;
};

// Admin-managed "banner" sponsorship slot — only ever shows the one festival
// an admin has currently placed there (permanent or within its schedule
// window). Renders nothing when the slot is empty.
export default function PromoCard({ festival }: PromoCardProps) {
  const t = usePageDict(pageDictionaries);
  if (!festival) return null;

  return (
    <Link
      href={`/festivals/${festival.slug ?? festival.id}`}
      className="cinema-card-holo relative w-full h-48 sm:h-52 rounded-[22px] overflow-hidden group cursor-pointer transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_22px_50px_-16px_rgba(124,58,237,0.42)] border border-slate-200/80 dark:border-violet-400/25 active:scale-[0.99] block"
    >
      {/* Background Event Photo (Fully Visible with Subtle Zoom on Hover) */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        {festival.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={festival.image}
            alt={festival.name}
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
          />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-black/40 via-transparent to-black/35 group-hover:from-black/30 group-hover:to-black/25 transition-all duration-300" />
      </div>

      {/* Decorative Border Glow on Hover */}
      <div className="absolute inset-0 border border-transparent group-hover:border-red/20 rounded-lg transition-all duration-300 z-10 pointer-events-none" />

      {/* Glassy Tag Indicator in top-left */}
      <div className="absolute top-3 left-3 bg-slate-900/80 dark:bg-slate-950/80 backdrop-blur-md px-3 py-1.5 rounded-md border border-white/10 text-[9px] font-black tracking-widest text-amber-400 z-10 shadow-sm uppercase">
        {t.promoCard.featuredEvent}
      </div>

      {/* Verified Badge positioned on the top-right corner */}
      {festival.isVerified && (
        <div className="absolute top-3 right-3 z-10">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold border border-emerald-500/30 bg-slate-900/85 dark:bg-slate-950/85 text-emerald-400 backdrop-blur-md shadow-sm">
            <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            {t.promoCard.verifiedEvent}
          </span>
        </div>
      )}

      {/* Name / location */}
      <div className="absolute bottom-3 left-3 right-3 z-10 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="text-white font-serif text-sm font-semibold truncate">{festival.name}</p>
          <p className="text-slate-300 text-[10px] truncate">{festival.location}</p>
        </div>
        <span className="shrink-0 bg-black/60 dark:bg-slate-900/60 backdrop-blur-md px-2.5 py-1 rounded text-[9px] font-semibold text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          {t.promoCard.clickToView}
        </span>
      </div>
    </Link>
  );
}
