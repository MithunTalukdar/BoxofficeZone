"use client";

import type { ReactNode } from "react";
import type { Partner } from "@/lib/partners-server";

type DefaultPartnerItem = {
  id: string;
  name: string;
  render: () => ReactNode;
};

const DEFAULT_MEDIA_PARTNERS: DefaultPartnerItem[] = [
  {
    id: "ukbulletins",
    name: "UKBulletins — Daily News & Bulletins",
    render: () => (
      <div className="flex items-center gap-2 select-none" aria-label="UKBulletins Daily News & Bulletins">
        <svg viewBox="0 0 20 26" className="w-4 h-6 shrink-0" fill="currentColor" aria-hidden="true">
          <rect x="2" y="2" width="2.4" height="22" rx="1" />
          <path d="M4.2 3.5h13.5l-2.6 5.2 2.6 5.2H4.2z" />
        </svg>
        <div className="flex flex-col leading-none">
          <span className="font-serif text-[15px] font-bold tracking-[0.06em] uppercase whitespace-nowrap">
            UKBULLETINS
          </span>
          <span className="h-px w-full bg-current opacity-40 my-1" />
          <span className="text-[7px] font-semibold tracking-[0.14em] uppercase opacity-75 whitespace-nowrap">
            Daily News &amp; Bulletins
          </span>
        </div>
      </div>
    ),
  },
  {
    id: "bollywood-insider",
    name: "Bollywood Insider",
    render: () => (
      <div className="inline-flex items-baseline select-none" aria-label="Bollywood Insider">
        <span className="font-sans text-[23px] font-extralight tracking-[-0.02em] lowercase leading-none whitespace-nowrap">
          bollyw
        </span>
        <span className="relative inline-block font-sans text-[23px] font-extralight tracking-[-0.02em] lowercase leading-none">
          o<span className="inline-block w-[6px]" />o
          <span className="absolute left-1/2 top-[54%] -translate-x-1/2 -translate-y-1/2 rounded-[2px] bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-950 px-1 py-[1px] text-[5.5px] font-bold tracking-[0.06em] uppercase leading-none shadow-xs whitespace-nowrap">
            insider
          </span>
        </span>
        <span className="font-sans text-[23px] font-extralight tracking-[-0.02em] lowercase leading-none whitespace-nowrap">
          d
        </span>
      </div>
    ),
  },
  {
    id: "the-rising-founder",
    name: "The Rising Founder",
    render: () => (
      <div
        className="inline-flex items-center gap-2 rounded-md border border-current/55 px-2.5 py-1.5 select-none"
        aria-label="The Rising Founder"
      >
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-[4px] bg-slate-800 dark:bg-slate-100 text-white dark:text-slate-950 text-[10px] font-black tracking-tight shrink-0">
          RF
        </span>
        <span className="flex flex-col leading-none">
          <span className="text-[7.5px] font-semibold tracking-[0.18em] uppercase opacity-80 whitespace-nowrap">
            The Rising
          </span>
          <span className="font-serif text-[16px] font-bold tracking-[-0.01em] whitespace-nowrap mt-0.5">
            Founder
          </span>
        </span>
      </div>
    ),
  },
  {
    id: "prime-bulletins",
    name: "Prime Bulletins",
    render: () => (
      <div className="relative inline-flex items-center pl-2.5 select-none" aria-label="Prime Bulletins">
        <span
          className="w-8 h-8 rounded-full bg-slate-500/35 dark:bg-violet-400/25 border border-current/15 shrink-0"
          aria-hidden="true"
        />
        <span className="-ml-5 font-sans text-[13.5px] font-extrabold tracking-[0.05em] uppercase whitespace-nowrap">
          PRIME BULLETINS
        </span>
      </div>
    ),
  },
  {
    id: "daily-viewer",
    name: "Daily Viewer",
    render: () => (
      <div className="inline-flex flex-col items-start select-none" aria-label="Daily Viewer">
        <span className="text-[9.5px] font-extrabold tracking-[0.02em] leading-none ml-1.5 mb-0.5 whitespace-nowrap">
          Daily
        </span>
        <span className="inline-flex items-center -skew-x-12 bg-slate-700 dark:bg-slate-200 text-white dark:text-slate-950 px-5 py-1 rounded-[2px] shadow-xs">
          <span className="skew-x-12 font-sans text-[15px] font-black tracking-[-0.01em] leading-none whitespace-nowrap">
            Viewer
          </span>
        </span>
      </div>
    ),
  },
  {
    id: "hindustan-metro",
    name: "Hindustan Metro",
    render: () => (
      <span
        className="font-display italic text-[20px] font-extrabold tracking-[0.03em] uppercase leading-none whitespace-nowrap select-none"
        aria-label="Hindustan Metro"
      >
        HINDUSTAN<span className="opacity-75 font-bold">METRO</span>
      </span>
    ),
  },
];

type RenderTile = {
  key: string;
  label: string;
  href?: string | null;
  node: ReactNode;
};

export default function PartnersMarquee({ partners }: { partners: Partner[] }) {
  const validDbPartners = partners.filter((p) => Boolean(p.image && p.image.trim()));
  const baseTiles: RenderTile[] =
    validDbPartners.length > 0
      ? validDbPartners.map((p) => ({
          key: p.id,
          label: p.name,
          href: p.link,
          node: (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={p.image}
              alt={p.name}
              className="h-8 md:h-9 w-auto max-w-[165px] object-contain opacity-80 group-hover:opacity-100 transition-all duration-300"
            />
          ),
        }))
      : DEFAULT_MEDIA_PARTNERS.map((item) => ({
          key: item.id,
          label: item.name,
          node: item.render(),
        }));

  // Guarantee seamless loop with zero blank gaps even on ultrawide displays
  const half: RenderTile[] = [];
  let round = 0;
  while (half.length < 12 && baseTiles.length > 0) {
    for (const tile of baseTiles) {
      half.push({ ...tile, key: `${tile.key}-${round}` });
    }
    round++;
  }

  const renderTile = (tile: RenderTile, hiddenCopy: boolean) => {
    const tileClass =
      "group relative flex items-center justify-center shrink-0 h-[74px] min-w-[210px] px-7 rounded-xl " +
      "border border-slate-200/80 dark:border-white/[0.08] " +
      "bg-white/75 dark:bg-white/[0.03] backdrop-blur-md " +
      "text-slate-600 dark:text-slate-300/85 opacity-90 " +
      "transition-all duration-300 " +
      "hover:-translate-y-0.5 hover:opacity-100 hover:text-slate-950 dark:hover:text-white " +
      "hover:border-violet-400/55 dark:hover:border-violet-400/50 " +
      "hover:bg-white dark:hover:bg-white/[0.07] " +
      "hover:shadow-[0_10px_28px_-10px_rgba(124,58,237,0.38),0_0_0_1px_rgba(56,189,248,0.18)]";

    const content = (
      <>
        <span
          className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/0 to-transparent group-hover:via-violet-400/80 transition-all duration-300"
          aria-hidden="true"
        />
        {tile.node}
      </>
    );

    if (tile.href) {
      return (
        <a
          key={`${hiddenCopy ? "b" : "a"}-${tile.key}`}
          href={tile.href}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={hiddenCopy ? -1 : undefined}
          aria-label={hiddenCopy ? undefined : tile.label}
          className={tileClass}
        >
          {content}
        </a>
      );
    }

    return (
      <div
        key={`${hiddenCopy ? "b" : "a"}-${tile.key}`}
        className={tileClass}
      >
        {content}
      </div>
    );
  };

  return (
    <div className="partners-marquee-shell cinema-card-holo relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/[0.09] bg-white/60 dark:bg-[#0b0e1e]/75 backdrop-blur-xl py-5 md:py-6 shadow-[0_18px_50px_-24px_rgba(15,23,42,0.18)] dark:shadow-[0_24px_64px_-24px_rgba(76,29,149,0.45)]">
      {/* Subtle top iridescent hairline */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-500/60 via-50% to-transparent"
        aria-hidden="true"
      />
      {/* Ambient left/right glow orbs matching hero/filmstrip palette */}
      <div
        className="pointer-events-none absolute -left-16 top-1/2 -translate-y-1/2 w-56 h-24 rounded-full bg-violet-500/12 dark:bg-violet-600/20 blur-2xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-16 top-1/2 -translate-y-1/2 w-56 h-24 rounded-full bg-cyan-400/10 dark:bg-cyan-500/15 blur-2xl"
        aria-hidden="true"
      />

      {/* Side-scrolling marquee viewport with soft edge fades */}
      <div className="partners-edge-fade relative overflow-hidden">
        <div className="partners-marquee-track flex items-center gap-4 md:gap-5 px-2">
          <div className="flex items-center gap-4 md:gap-5 shrink-0">
            {half.map((tile) => renderTile(tile, false))}
          </div>
          <div className="flex items-center gap-4 md:gap-5 shrink-0" aria-hidden="true">
            {half.map((tile) => renderTile(tile, true))}
          </div>
        </div>
      </div>
    </div>
  );
}
