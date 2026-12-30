"use client";

import type { CategoryLandingContent } from "@/lib/category-landing-server";
import type { Festival } from "@/lib/data";
import FestivalCard from "@/app/festivals/components/FestivalCard";
import LandingPageClient from "@/components/LandingPageClient";

const ITEM_ICONS = [
  (
    <svg key="0" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  (
    <svg key="1" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
    </svg>
  ),
  (
    <svg key="2" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  (
    <svg key="3" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .672-3 1.5S10.343 11 12 11s3 .672 3 1.5-1.343 1.5-3 1.5m0-6V6m0 1.5V6m0 12v-1.5m0 1.5v-1.5m0-9c1.11 0 2.08.402 2.599 1M9.401 15c.519.598 1.488 1 2.599 1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  (
    <svg key="4" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2z" />
    </svg>
  ),
  (
    <svg key="5" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4h16v12H5.17L4 17.17V4z" />
    </svg>
  ),
];

const TRUST_CHIPS = [
  { label: "Global reach", icon: "globe" },
  { label: "Secure payments", icon: "shield" },
  { label: "Real-time dashboard", icon: "bolt" },
] as const;

function ChipIcon({ icon }: { icon: (typeof TRUST_CHIPS)[number]["icon"] }) {
  if (icon === "globe") {
    return (
      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="9" /><path strokeLinecap="round" d="M3 12h18M12 3c2.5 2.7 3.75 6 3.75 9S14.5 18.3 12 21c-2.5-2.7-3.75-6-3.75-9S9.5 5.7 12 3z" />
      </svg>
    );
  }
  if (icon === "shield") {
    return (
      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4" />
      </svg>
    );
  }
  return (
    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
      <path d="M13 2 3 14h6l-1 8 11-14h-7l1-6z" />
    </svg>
  );
}

// Video plays either as a YouTube embed (if the admin pastes a YouTube link)
// or directly from wherever it's hosted (an uploaded base64 data: URI, same
// inline-storage convention as every other admin media field, or a direct
// file URL) — no Vimeo.
function toYouTubeEmbed(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([\w-]{6,})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : null;
}

function Walkthrough({ video, image, accent }: { video: string; image: string | null; accent: string }) {
  const youtubeEmbed = toYouTubeEmbed(video);

  return (
    <div className="relative">
      <div className="orb w-72 h-72 -top-10 -left-10" style={{ opacity: 0.25, backgroundColor: accent }} />
      <div className="orb w-72 h-72 -bottom-10 -right-10" style={{ opacity: 0.2, backgroundColor: accent, animationDelay: "-6s" }} />
      <div className="relative rounded-2xl p-1.5" style={{ background: `linear-gradient(135deg, ${accent}55, transparent 60%)` }}>
        <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-950 shadow-2xl">
          {youtubeEmbed ? (
            <iframe loading="lazy" src={youtubeEmbed} className="absolute inset-0 w-full h-full" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen title="How it works" />
          ) : (
            <video preload="metadata" src={video} poster={image ?? undefined} className="absolute inset-0 w-full h-full object-cover" controls />
          )}
        </div>
      </div>
      <div
        className="absolute -bottom-4 left-6 sm:left-10 px-4 py-2 rounded-full text-[11px] font-black uppercase tracking-wider text-white shadow-lg flex items-center gap-1.5"
        style={{ backgroundColor: accent }}
      >
        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
        How it works
      </div>
    </div>
  );
}

export default function CategoryLandingClient({
  content,
  featuredFestivals,
  accent = "#e22635",
}: {
  content: CategoryLandingContent;
  featuredFestivals: Festival[];
  accent?: string;
}) {
  return (
    <main className="category-page pb-24 overflow-x-hidden">
      <LandingPageClient />

      {/* Hero — full-bleed image, same visual weight as the homepage hero */}
      <section className="relative min-h-[85vh] flex flex-col justify-center overflow-hidden pt-20">
        <div className="absolute inset-0 z-0">
          {content.heroImage ? (
            <img src={content.heroImage} alt="" className="w-full h-full object-cover object-center opacity-40" />
          ) : (
            <div className="w-full h-full" style={{ background: `radial-gradient(circle at 30% 20%, ${accent}22, transparent 60%)` }} />
          )}
          <div className="absolute inset-0 hero-gradient" />
        </div>

        <div className="orb w-[420px] h-[420px] -top-32 -left-40" style={{ backgroundColor: accent, opacity: 0.16 }} />
        <div className="orb w-96 h-96 bottom-0 -right-24" style={{ backgroundColor: accent, opacity: 0.12, animationDelay: "-6s" }} />

        <div className="relative z-10 max-w-4xl mx-auto px-6 lg:px-8 text-center">
          <div className="section-label mb-6 mx-auto reveal">{content.heroLabel}</div>
          <h1 className="font-serif text-5xl md:text-6xl lg:text-7xl font-bold leading-[1.08] mb-6 text-slate-900 dark:text-white reveal" style={{ transitionDelay: "0.08s" }}>
            {content.heroTitleLine1}
            <br />
            <span className="text-gradient">{content.heroTitleLine2}</span>
          </h1>
          <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto text-lg leading-relaxed mb-9 reveal" style={{ transitionDelay: "0.16s" }}>
            {content.heroSubtitle}
          </p>

          <div className="flex items-center justify-center gap-3 flex-wrap mb-10 reveal" style={{ transitionDelay: "0.24s" }}>
            <a href={content.ctaButtonLink} className="btn-red px-8 py-3.5 text-sm inline-block">
              {content.ctaButtonText}
            </a>
            <a href={content.ctaSecondaryLink} className="btn-ghost px-8 py-3.5 text-sm inline-block">
              {content.ctaSecondaryText}
            </a>
          </div>

          <div className="flex items-center justify-center gap-2.5 flex-wrap reveal" style={{ transitionDelay: "0.32s" }}>
            {TRUST_CHIPS.map((c) => (
              <span
                key={c.label}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-bold glass border border-slate-200/60 dark:border-slate-700/60 text-slate-600 dark:text-slate-300"
              >
                <span style={{ color: accent }}><ChipIcon icon={c.icon} /></span>
                {c.label}
              </span>
            ))}
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-20 bg-linear-to-t from-canvas to-transparent pointer-events-none z-10" />
      </section>

      {content.heroVideo && (
        <section className="px-6 lg:px-8 -mt-6 relative z-10">
          <div className="max-w-3xl mx-auto reveal">
            <Walkthrough video={content.heroVideo} image={content.heroImage} accent={accent} />
          </div>
        </section>
      )}

      {/* About / explainer — text + highlight panel */}
      <section className="px-6 lg:px-8 mt-28">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-5 gap-10 items-center">
          <div className="lg:col-span-3 reveal">
            <div className="section-label mb-4">The basics</div>
            <h2 className="font-serif text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-5 leading-tight">{content.aboutHeading}</h2>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-line text-[15px]">{content.aboutBody}</p>
          </div>
          <div className="lg:col-span-2 reveal" style={{ transitionDelay: "0.1s" }}>
            <div
              className="glass-red rounded-2xl p-8 relative overflow-hidden"
              style={{ borderColor: `${accent}33` }}
            >
              <div className="absolute inset-0 pointer-events-none" style={{ background: `linear-gradient(135deg, ${accent}14, transparent)` }} />
              <div className="relative">
                <div
                  className="w-14 h-14 rounded-xl flex items-center justify-center mb-5 shadow-lg"
                  style={{ background: `linear-gradient(135deg, ${accent}, ${accent}bb)`, boxShadow: `0 10px 30px ${accent}40` }}
                >
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white mb-2">Built for {content.heroLabel.toLowerCase()}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  Submissions, judging, results, and (where it applies) ticketing all run through one BoxOfficeZone dashboard — for organizers and creators alike.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits — bento grid */}
      <section className="px-6 lg:px-8 mt-28">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14 reveal">
            <div className="section-label mb-5 mx-auto">Why BoxOfficeZone</div>
            <h2 className="font-serif text-3xl md:text-4xl font-bold text-slate-900 dark:text-white">How we help you run it</h2>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {content.benefits.map((b, i) => {
              const isHighlight = i === 0;
              return (
                <div
                  key={b.title}
                  className={`rounded-xl p-7 card-hover reveal relative overflow-hidden group ${isHighlight ? "glass-red" : "glass"}`}
                  style={{ transitionDelay: `${i * 0.06}s`, borderColor: isHighlight ? `${accent}33` : undefined }}
                >
                  {isHighlight && <div className="absolute inset-0 pointer-events-none" style={{ background: `linear-gradient(135deg, ${accent}12, transparent)` }} />}
                  <div className="relative flex gap-4">
                    <div
                      className="w-12 h-12 rounded-lg flex items-center justify-center shrink-0 border transition-colors"
                      style={
                        isHighlight
                          ? { background: `linear-gradient(135deg, ${accent}, ${accent}bb)`, boxShadow: `0 8px 24px ${accent}40`, borderColor: "transparent" }
                          : { backgroundColor: `${accent}14`, borderColor: `${accent}30`, color: accent }
                      }
                    >
                      <span className={isHighlight ? "text-white" : ""}>{ITEM_ICONS[i % ITEM_ICONS.length]}</span>
                    </div>
                    <div>
                      <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white mb-1.5">{b.title}</h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{b.desc}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works — connected timeline */}
      <section className="px-6 lg:px-8 mt-28">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-14 reveal">
            <div className="section-label mb-5 mx-auto">The process</div>
            <h2 className="font-serif text-3xl md:text-4xl font-bold text-slate-900 dark:text-white">{content.howItWorksHeading}</h2>
          </div>
          <div className="relative">
            <div
              className="absolute left-6 top-3 bottom-3 w-px hidden sm:block"
              style={{ background: `linear-gradient(to bottom, ${accent}66, ${accent}11)` }}
            />
            <div className="space-y-4">
              {content.steps.map((s, i) => (
                <div key={s.title} className="relative flex items-start gap-5 reveal" style={{ transitionDelay: `${i * 0.08}s` }}>
                  <span
                    className="relative z-10 shrink-0 w-12 h-12 rounded-full flex items-center justify-center font-serif text-base font-bold text-white shadow-lg"
                    style={{ background: `linear-gradient(135deg, ${accent}, ${accent}bb)`, boxShadow: `0 8px 20px ${accent}45` }}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="flex-1 p-5 rounded-xl glass card-hover">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">{s.title}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* See it in action */}
      {featuredFestivals.length > 0 && (
        <section className="px-6 lg:px-8 mt-28">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12 reveal">
              <div className="section-label mb-5 mx-auto">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ backgroundColor: accent }} />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5" style={{ backgroundColor: accent }} />
                </span>
                Live on BoxOfficeZone
              </div>
              <h2 className="font-serif text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-3">See it in action</h2>
              <p className="text-slate-500 dark:text-slate-400 max-w-xl mx-auto">
                Real events on the platform right now — this is exactly what your listing and card will look like.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {featuredFestivals.map((fest, i) => (
                <div key={fest.id} className="reveal h-full" style={{ transitionDelay: `${i * 0.08}s` }}>
                  <FestivalCard fest={fest} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA — same weight as the homepage's CTABanner */}
      <section className="px-6 lg:px-8 mt-28">
        <div className="max-w-6xl mx-auto">
          <div className="relative rounded-2xl overflow-hidden">
            {content.heroImage && (
              <img src={content.heroImage} alt="" className="absolute inset-0 w-full h-full object-cover opacity-20" />
            )}
            <div className="absolute inset-0 bg-white/90 dark:bg-slate-900/92" />
            <div
              className="absolute inset-0"
              style={{ background: `linear-gradient(135deg, ${accent}18, transparent 55%)` }}
            />
            <div className="orb w-96 h-96 -right-24 -top-24" style={{ backgroundColor: accent, opacity: 0.18 }} />

            <div className="relative z-10 py-16 px-8 md:px-16 flex flex-col md:flex-row items-center justify-between gap-10">
              <div className="text-center md:text-left reveal">
                <div className="section-label mb-4 mx-auto md:mx-0">Get started</div>
                <h2 className="font-serif text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-4">{content.ctaHeading}</h2>
                <p className="text-slate-600 dark:text-slate-400 max-w-lg">{content.ctaSubtitle}</p>
              </div>
              <div className="flex flex-col gap-3 items-center shrink-0 reveal" style={{ transitionDelay: "0.15s" }}>
                <a href={content.ctaButtonLink} className="btn-red px-10 py-4 text-base inline-block whitespace-nowrap">
                  {content.ctaButtonText}
                </a>
                <a href={content.ctaSecondaryLink} className="text-slate-600 dark:text-slate-400 text-sm hover:text-red transition-colors">
                  {content.ctaSecondaryText}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
