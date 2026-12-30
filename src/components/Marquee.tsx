"use client";

import { useEffect, useState } from "react";

type BrandLogo = {
  id: string;
  name: string;
  image: string;
  link: string | null;
};

function LogoItem({ logo }: { logo: BrandLogo }) {
  const img = logo.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={logo.image}
      alt={logo.name}
      className="h-6 md:h-9 w-auto max-w-[120px] object-contain"
    />
  ) : (
    <span className="text-sm md:text-base font-bold text-slate-400">{logo.name}</span>
  );

  return (
    <div className="flex items-center gap-4 md:gap-8">
      <div className="flex items-center gap-3 opacity-60 hover:opacity-100 transition-all duration-300">
        {logo.link ? (
          <a href={logo.link} target="_blank" rel="noopener noreferrer">
            {img}
          </a>
        ) : (
          img
        )}
      </div>
      <span className="text-red/40 text-lg md:text-2xl">✦</span>
    </div>
  );
}

export default function Marquee() {
  const [logos, setLogos] = useState<BrandLogo[]>([]);

  useEffect(() => {
    fetch("/api/v1/home/brand-logos")
      .then((r) => r.json())
      .then((json) => setLogos(json.data ?? []))
      .catch(() => setLogos([]));
  }, []);

  if (!logos.length) return null;

  return (
    <div className="py-4 md:py-8 relative z-10 border-y border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 backdrop-blur-sm overflow-hidden">
      <div className="marquee-wrap">
        <div className="marquee-track flex gap-4 md:gap-8">
          {/* Render three sets to ensure seamless infinite scroll */}
          {logos.map((logo) => <LogoItem key={`a-${logo.id}`} logo={logo} />)}
          {logos.map((logo) => <LogoItem key={`b-${logo.id}`} logo={logo} />)}
          {logos.map((logo) => <LogoItem key={`c-${logo.id}`} logo={logo} />)}
        </div>
      </div>
    </div>
  );
}
