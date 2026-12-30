import Artwork from "@/components/Artwork";
import { cookies } from "next/headers";
import { getHomeTestimonials } from "@/lib/testimonials-server";
import { resolveTestimonialQuote } from "@/lib/testimonials";
import { DEFAULT_LOCALE, LOCALE_COOKIE, getDictionary, isSupportedLocale } from "@/lib/i18n";

// Custom Micro SVG Icons for homepage (avoiding emojis)
const StarIcon = () => (
  <svg className="w-3.5 h-3.5 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
  </svg>
);

const TrophyIcon = () => (
  <svg className="w-4 h-4 text-red shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 15a3 3 0 100-6 3 3 0 000 6z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25c0-1.657-1.343-3-3-3H6.75m12.75 3v5.197m0-5.197a3 3 0 00-3-3h-1.5m3 3a3 3 0 00-3 3v2.857M6.75 8.25c0-1.657 1.343-3 3-3H12m-5.25 3v5.197m0-5.197a3 3 0 013-3h1.5m-4.5 3a3 3 0 013 3v2.857m-3 0h7.5m-6 3h4.5M12 18.75v-1.5" />
  </svg>
);

const CameraIcon = () => (
  <svg className="w-4 h-4 text-red shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 47.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
  </svg>
);

const PenIcon = () => (
  <svg className="w-4 h-4 text-red shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
  </svg>
);

const ClapperIcon = () => (
  <svg className="w-4 h-4 text-red shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 01-1.125-1.125V10.5h19.5v7.875c0 .621-.504 1.125-1.125 1.125m-17.25 0h17.25M3.375 6h17.25m-17.25 0a1.125 1.125 0 00-1.125 1.125V10.5h19.5V7.125c0-.621-.504-1.125-1.125-1.125m-17.25 0h17.25M6 6v4.5m4-4.5v4.5m4-4.5v4.5m4-4.5v4.5" />
  </svg>
);

export default async function Testimonials() {
  const testimonialsData = await getHomeTestimonials();
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get(LOCALE_COOKIE)?.value;
  const locale = isSupportedLocale(localeCookie) ? localeCookie! : DEFAULT_LOCALE;
  const t = getDictionary(locale).home.testimonials;

  if (!testimonialsData.length) return null;

  const getIcon = (type: string) => {
    switch (type) {
      case "trophy":
        return <TrophyIcon />;
      case "camera":
        return <CameraIcon />;
      case "pen":
        return <PenIcon />;
      case "clapper":
        return <ClapperIcon />;
      default:
        return <TrophyIcon />;
    }
  };

  return (
    <section id="testimonials" aria-labelledby="stories-heading" className="py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <div className="cine-reveal cine-left">
            <div className="section-label cine-kicker mb-3">{t.label}</div>
            <h2 id="stories-heading" className="cine-title font-serif text-4xl md:text-5xl font-bold text-slate-900 dark:text-white">
              {t.titleStart} <span className="text-gradient">{t.titleGradient}</span>
            </h2>
            <p className="cine-sub mt-3 text-slate-600 dark:text-slate-300 max-w-xl">{t.subtitle}</p>
          </div>
          <a href="/testimonials" className="btn-red px-5 py-3 text-sm">
            {t.readAllStories} <span aria-hidden="true">→</span>
          </a>
        </header>
        <div className="grid gap-5 md:grid-cols-2">
          {testimonialsData.map((item) => {
            const rating = Math.min(5, Math.max(0, Math.floor(item.rating ?? 0)));
            return (
              <figure key={item.id} className={`cinema-card-holo flex flex-col min-w-0 rounded-3xl p-6 sm:p-8 wrap-anywhere border md:last:odd:col-span-2 ${item.featured ? "glass-red border-red/30 shadow-[0_18px_46px_rgba(124,58,237,0.16)]" : "glass border-slate-300/50 dark:border-white/15"}`}>
                <div className="flex items-center justify-between mb-5">
                  <span aria-hidden="true" className="font-serif text-6xl text-red leading-none h-8">“</span>
                  {rating > 0 && (
                    <span role="img" aria-label={`${rating} / 5`} className="flex gap-1">
                      {Array.from({ length: rating }, (_, index) => <StarIcon key={index} />)}
                    </span>
                  )}
                </div>
                <blockquote className="font-serif text-xl sm:text-2xl leading-relaxed text-slate-900 dark:text-slate-50 max-w-3xl mb-7">
                  {resolveTestimonialQuote(item, locale)}
                </blockquote>
                <figcaption className="mt-auto flex flex-wrap items-center gap-3 border-t border-slate-300/60 dark:border-white/15 pt-5">
                  {item.image ? (
                    <Artwork src={item.image} alt="" className="w-12 h-12 rounded-full object-cover shrink-0" />
                  ) : (
                    <span aria-hidden="true" className="grid place-items-center w-12 h-12 rounded-full bg-red/10 font-bold text-red">
                      {Array.from(item.name)[0]}
                    </span>
                  )}
                  <div className="flex-1 min-w-32">
                    <div className="font-bold text-slate-900 dark:text-white">{item.name}</div>
                    <div className="text-sm text-slate-600 dark:text-slate-300">{[item.role, item.location].filter(Boolean).join(" · ")}</div>
                  </div>
                  {item.targetValue && (
                    <div className="flex items-center gap-2 rounded-xl px-3 py-2 bg-slate-500/10 text-sm text-slate-700 dark:text-slate-200">
                      {getIcon(item.iconType)}
                      <span>{item.targetLabel} <strong>{item.targetValue}</strong></span>
                    </div>
                  )}
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}
