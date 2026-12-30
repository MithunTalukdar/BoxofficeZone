import { cookies } from "next/headers";
import { getHomePartnersSection } from "@/lib/partners-server";
import { DEFAULT_LOCALE, LOCALE_COOKIE, getDictionary, isSupportedLocale } from "@/lib/i18n";
import PartnersMarquee from "@/components/PartnersMarquee";

export default async function Partners() {
  const { visible, partners } = await getHomePartnersSection();

  if (!visible) return null;

  const cookieStore = await cookies();
  const localeCookie = cookieStore.get(LOCALE_COOKIE)?.value;
  const locale = isSupportedLocale(localeCookie) ? localeCookie! : DEFAULT_LOCALE;
  const t = getDictionary(locale).home.partners;

  return (
    <section id="our-partners" className="py-12 md:py-16 bg-transparent">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8 md:mb-10 cine-reveal flex flex-col items-center gap-3">
          <span className="cine-kicker inline-flex items-center gap-2 rounded-full border border-violet-500/25 dark:border-violet-400/25 bg-violet-500/[0.06] dark:bg-violet-500/10 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-violet-700 dark:text-violet-300">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-500 dark:bg-cyan-400 shadow-[0_0_8px_rgba(139,92,246,0.9)]" />
            Featured Media &amp; Press
          </span>
          <h2 className="cine-title font-serif text-3xl md:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
            {t.title}
          </h2>
          <div className="cine-bar h-[2px] w-20 rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 opacity-85" />
        </div>
        <PartnersMarquee partners={partners} />
      </div>
    </section>
  );
}
