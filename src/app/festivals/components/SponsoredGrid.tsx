"use client";

import { useBuyTicketGuard, BuyTicketGateModal } from "@/components/BuyTicketGateModal";

import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalsListing";

type SponsoredGridProps = {
  festivals: { id: number | string; slug?: string; hasTickets?: boolean; name: string; logo: string }[];
};

export default function SponsoredGrid({ festivals }: SponsoredGridProps) {
  const t = usePageDict(pageDictionaries);
  const { gateOpen, setGateOpen, guardBuyClick } = useBuyTicketGuard();
  return (
    <section>
      <div className="grid grid-cols-4 sm:grid-cols-12 md:grid-cols-12 lg:grid-cols-6 gap-2 sm:gap-3">
        {festivals.map((fest) => (
          <a
            key={fest.id}
            href={fest.hasTickets ? "/festivals/checkout?slug=" + encodeURIComponent(fest.slug ?? fest.id) : "/festivals/" + (fest.slug ?? fest.id)}
              onClick={fest.hasTickets ? guardBuyClick : undefined}
            className="group relative aspect-square rounded-lg overflow-hidden block"
          >
            <img
              src={fest.logo}
              alt={fest.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/75 dark:bg-black/80 opacity-0 group-focus-visible:opacity-100 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center p-2">
              <span className="text-white font-medium text-[10px] sm:text-xs text-center border border-white/50 hover:border-white hover:bg-white/10 transition-colors px-2.5 py-1.5 rounded-md">
                {fest.hasTickets ? t.festivalCard.buyTickets : t.sponsoredGrid.viewFestival}
              </span>
            </div>
          </a>
        ))}
      </div>
      <BuyTicketGateModal open={gateOpen} onClose={() => setGateOpen(false)} />
    </section>
  );
}
