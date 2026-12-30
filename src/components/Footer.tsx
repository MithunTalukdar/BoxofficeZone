"use client";

import BrandMark from "@/components/BrandMark";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { ArrowRight, ArrowUp, Mail } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useUser } from "@/context/UserContext";
import CookieSettingsModal from "@/components/CookieSettingsModal";
import OffersModal from "@/components/OffersModal";
import CinemaFilmstripMarquee from "@/components/CinemaFilmstripMarquee";
import type { FestivalCardData } from "@/lib/festival-mapper";

type SocialLink = { id: string; platform: string; icon: string; url: string; color: string | null };

const LINK_CLS =
  "group inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-600 dark:text-slate-300/90 hover:text-violet-700 dark:hover:text-white transition-all duration-200 hover:translate-x-0.5 text-left";

const LINK_DOT = (
  <span
    aria-hidden="true"
    className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600 group-hover:bg-violet-500 dark:group-hover:bg-cyan-400 group-hover:shadow-[0_0_8px_rgba(34,211,238,0.8)] transition-all shrink-0"
  />
);

const COL_HEADING_CLS =
  "font-bold text-[10.5px] uppercase tracking-[0.2em] text-violet-700 dark:text-violet-300 mb-4 flex items-center gap-2";

export default function Footer({
  variant = "public",
  initialReelFestivals,
}: {
  variant?: "public" | "dashboard";
  initialReelFestivals?: FestivalCardData[];
}) {
  const { t } = useLanguage();
  const { user } = useUser();
  const [cookieSettingsOpen, setCookieSettingsOpen] = useState(false);
  const [offersOpen, setOffersOpen] = useState(false);
  const [hiddenCategories, setHiddenCategories] = useState<string[] | null>(null);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([]);
  const offersAudience = user?.role === "organizer" ? "organizer" : user?.role === "creator" ? "creator" : "guest";
  const isDashboard = variant === "dashboard";
  const useLogoHref =
    user?.role === "organizer"
      ? "/organizer-dashboard?section=submission-branding"
      : "/creator-dashboard?section=logo-buttons";

  useEffect(() => {
    fetch("/api/v1/public/social-links")
      .then((r) => r.json())
      .then((json) => {
        setSocialLinks(json.data ?? []);
        setHiddenCategories(json.hiddenCategories ?? []);
      })
      .catch(() => setHiddenCategories([]));
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
    <CinemaFilmstripMarquee variant="footer" festivals={initialReelFestivals} />
    <footer className="site-footer relative overflow-hidden pt-14 pb-10 px-5 sm:px-8 lg:px-10">
      {/* Top iridescent hairline fused cleanly beneath the 35mm filmstrip */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-violet-500/70 via-fuchsia-500/80 to-cyan-400/70"
      />
      {/* Ambient spotlight orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-28 top-12 w-80 h-80 rounded-full bg-violet-500/10 dark:bg-violet-600/18 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-28 bottom-12 w-80 h-80 rounded-full bg-cyan-400/10 dark:bg-cyan-500/14 blur-3xl"
      />

      <div className="max-w-7xl mx-auto relative z-10">
        {isDashboard ? (
          <div className="rounded-[24px] border border-slate-200/80 dark:border-white/[0.09] bg-white/70 dark:bg-white/[0.025] backdrop-blur-xl px-6 py-8 sm:px-10 flex flex-col items-center text-center shadow-[0_18px_48px_-24px_rgba(15,23,42,0.16)] dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.5)]">
            <Link href="/" className="flex items-center gap-3 mb-3 group shrink-0">
              <BrandMark className="h-9 w-auto drop-shadow-md group-hover:scale-105 transition-transform" />
              <span className="text-slate-900 dark:text-white font-bold text-xl tracking-tight">
                BoxOffice<span className="text-gradient">Zone</span>
              </span>
            </Link>
            <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm leading-relaxed mb-6 max-w-xl">
              {t("footer.tagline")}
            </p>

            {/* Dashboard Footer Line 1 */}
            <div className="flex flex-wrap justify-center gap-x-6 gap-y-2.5 mb-4 text-sm font-semibold text-slate-700 dark:text-slate-200">
              <Link href="/how-it-works" className="hover:text-violet-600 dark:hover:text-cyan-300 transition-colors">{t("footer.howItWorks")}</Link>
              <Link href="/festivals" className="hover:text-violet-600 dark:hover:text-cyan-300 transition-colors">{t("footer.findFestivals")}</Link>
              <Link href="/tickets" className="hover:text-violet-600 dark:hover:text-cyan-300 transition-colors">{t("footer.buyTickets")}</Link>
              <Link href="/projects" className="hover:text-violet-600 dark:hover:text-cyan-300 transition-colors">{t("footer.buyProjects")}</Link>
              <Link href="/dcp-required" className="hover:text-violet-600 dark:hover:text-cyan-300 transition-colors">DCP</Link>
              <Link href={useLogoHref} className="hover:text-violet-600 dark:hover:text-cyan-300 transition-colors">{t("footer.useLogo")}</Link>
              <Link href="/testimonials" className="hover:text-violet-600 dark:hover:text-cyan-300 transition-colors">{t("footer.testimonials")}</Link>
            </div>

            {/* Dashboard Footer Line 2 */}
            <div className="flex flex-wrap justify-center items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Link href="/terms?tab=privacy-policy" className="hover:text-slate-900 dark:hover:text-white transition-colors">{t("footer.privacyPolicy")}</Link>
              <Link href="/terms?tab=terms-and-conditions" className="hover:text-slate-900 dark:hover:text-white transition-colors">{t("footer.termsConditions")}</Link>
              <Link href="/terms?tab=refund-and-cancellation-policy" className="hover:text-slate-900 dark:hover:text-white transition-colors">{t("footer.cancelRefundShort")}</Link>
              <Link href="/terms?tab=legal-notice" className="hover:text-slate-900 dark:hover:text-white transition-colors">{t("footer.legalNotice")}</Link>
              <Link href="/news" className="hover:text-slate-900 dark:hover:text-white transition-colors">{t("footer.news")}</Link>
              <Link href="/help" className="hover:text-slate-900 dark:hover:text-white transition-colors">{t("footer.helpFaq")}</Link>
              <Link href="/contact" className="hover:text-slate-900 dark:hover:text-white transition-colors">{t("footer.contact")}</Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pb-12">
            {/* Left Brand Showcase Card */}
            <div className="lg:col-span-4 rounded-[24px] border border-slate-200/80 dark:border-white/[0.09] bg-white/75 dark:bg-white/[0.03] backdrop-blur-xl p-7 flex flex-col justify-between gap-6 shadow-[0_18px_48px_-24px_rgba(15,23,42,0.14)] dark:shadow-[0_24px_64px_-24px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)]">
              <div className="space-y-4">
                <Link href="/" className="inline-flex items-center gap-3 group">
                  <BrandMark className="h-10 w-auto drop-shadow-md group-hover:scale-105 transition-transform" />
                  <span className="text-slate-900 dark:text-white font-bold text-2xl tracking-tight">
                    BoxOffice<span className="text-gradient">Zone</span>
                  </span>
                </Link>

                <p className="text-slate-600 dark:text-slate-300/90 text-sm leading-relaxed pl-3.5 border-l-2 border-violet-500/45 dark:border-violet-400/50">
                  {t("footer.tagline")}
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Link
                    href="/festivals"
                    className="btn-red inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold shadow-[0_8px_22px_rgba(124,58,237,0.35)]"
                  >
                    <span>{t("footer.findFestivals")}</span>
                    <ArrowRight size={13} />
                  </Link>
                  <Link
                    href="/contact"
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 dark:border-white/15 bg-white/80 dark:bg-white/[0.05] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-violet-400/60 dark:hover:border-cyan-400/60 hover:text-violet-700 dark:hover:text-white transition-all"
                  >
                    {t("footer.contact")}
                  </Link>
                </div>
              </div>

              {/* Support & Social Dock */}
              <div className="space-y-4 pt-5 border-t border-slate-200/70 dark:border-white/[0.08]">
                <div className="rounded-2xl border border-slate-200/75 dark:border-white/[0.08] bg-slate-50/70 dark:bg-slate-950/45 p-4 space-y-2.5 text-left">
                  <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-violet-700 dark:text-cyan-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" aria-hidden="true" />
                    Support Desk
                  </div>
                  <p className="text-[12px] text-slate-600 dark:text-slate-300/90 leading-snug">
                    Monday – Saturday · 10:00 a.m. – 6:00 p.m. (IST)
                  </p>
                  <a
                    href="mailto:support@boxofficezone.com"
                    className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-violet-700 dark:text-violet-300 hover:text-fuchsia-600 dark:hover:text-cyan-300 transition-colors break-all"
                  >
                    <Mail size={12} className="shrink-0" />
                    support@boxofficezone.com
                  </a>
                </div>

                {socialLinks.length > 0 ? (
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500 mb-3">
                      Follow Us
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {socialLinks.map((link) => (
                        <a
                          key={link.id}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`w-9 h-9 bg-slate-100/80 dark:bg-white/[0.05] rounded-xl flex items-center justify-center transition-all border border-slate-200/80 dark:border-white/10 hover:-translate-y-0.5 hover:border-violet-400/60 dark:hover:border-cyan-400/50 hover:shadow-[0_8px_20px_-8px_rgba(124,58,237,0.45)] ${
                            link.color ? "" : "text-slate-600 dark:text-slate-300 hover:text-violet-600 dark:hover:text-white"
                          }`}
                          style={link.color ? { color: link.color } : undefined}
                          aria-label={link.platform}
                        >
                          <Icon icon={link.icon} width={16} height={16} />
                        </a>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/how-it-works"
                      className="rounded-xl border border-slate-200/75 dark:border-white/[0.08] bg-white/70 dark:bg-white/[0.03] px-3 py-2 text-[11.5px] font-semibold text-slate-700 dark:text-slate-200 hover:border-violet-400/55 dark:hover:border-cyan-400/50 transition-all text-center"
                    >
                      {t("footer.howItWorks")}
                    </Link>
                    <Link
                      href="/tickets"
                      className="rounded-xl border border-slate-200/75 dark:border-white/[0.08] bg-white/70 dark:bg-white/[0.03] px-3 py-2 text-[11.5px] font-semibold text-slate-700 dark:text-slate-200 hover:border-violet-400/55 dark:hover:border-cyan-400/50 transition-all text-center"
                    >
                      {t("footer.buyTickets")}
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* Right Multi-Column Executive Link Grid */}
            <div className="lg:col-span-8 rounded-[24px] border border-slate-200/80 dark:border-white/[0.09] bg-white/65 dark:bg-white/[0.025] backdrop-blur-xl p-7 sm:p-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 shadow-[0_18px_48px_-24px_rgba(15,23,42,0.12)] dark:shadow-[0_24px_64px_-24px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.06)]">
              {/* Column 1: Explore & Services */}
              <div>
                <h3 className={COL_HEADING_CLS} style={{ fontFamily: "var(--crest)" }}>
                  <span className="h-1.5 w-1.5 rounded-full bg-violet-500 dark:bg-cyan-400 shadow-[0_0_8px_rgba(139,92,246,0.85)]" />
                  Explore
                </h3>
                <ul className="space-y-2">
                  {hiddenCategories && !hiddenCategories.includes("film-festivals") && <li><Link href="/film-festivals" className={LINK_CLS}>{LINK_DOT}{t("footer.filmFestivals")}</Link></li>}
                  {hiddenCategories && !hiddenCategories.includes("script-contests") && <li><Link href="/script-contests" className={LINK_CLS}>{LINK_DOT}{t("footer.scriptContests")}</Link></li>}
                  {hiddenCategories && !hiddenCategories.includes("photography-contests") && <li><Link href="/photography-contests" className={LINK_CLS}>{LINK_DOT}{t("footer.photographyContests")}</Link></li>}
                  {hiddenCategories && !hiddenCategories.includes("music-contests") && <li><Link href="/music-contests" className={LINK_CLS}>{LINK_DOT}{t("footer.musicContests")}</Link></li>}
                  {hiddenCategories && !hiddenCategories.includes("dance-festival") && <li><Link href="/dance-festival" className={LINK_CLS}>{LINK_DOT}{t("footer.danceFestival")}</Link></li>}
                  {hiddenCategories && !hiddenCategories.includes("art-craft-exhibition") && <li><Link href="/art-craft-exhibition" className={LINK_CLS}>{LINK_DOT}{t("footer.artCraftExhibition")}</Link></li>}
                  {hiddenCategories && !hiddenCategories.includes("drama-festivals") && <li><Link href="/drama-festivals" className={LINK_CLS}>{LINK_DOT}{t("footer.dramaFestivals")}</Link></li>}
                  {hiddenCategories && !hiddenCategories.includes("online-festival") && <li><Link href="/online-festival" className={LINK_CLS}>{LINK_DOT}{t("footer.onlineFestival")}</Link></li>}
                  <li><Link href="/services" className={LINK_CLS}>{LINK_DOT}{t("footer.services")}</Link></li>
                  {hiddenCategories && !hiddenCategories.includes("workshops") && <li><Link href="/workshops" className={LINK_CLS}>{LINK_DOT}{t("footer.workshops")}</Link></li>}
                  <li><Link href="/marketing" className={LINK_CLS}>{LINK_DOT}{t("footer.marketing")}</Link></li>
                  <li><Link href="/creative-services" className={LINK_CLS}>{LINK_DOT}{t("footer.design")}</Link></li>
                  <li><Link href="/projects" className={LINK_CLS}>{LINK_DOT}{t("footer.buyProjects")}</Link></li>
                  <li><Link href="/dcp-required" className={LINK_CLS}>{LINK_DOT}DCP</Link></li>
                </ul>
              </div>

              {/* Column 2: Platform & Support */}
              <div>
                <h3 className={COL_HEADING_CLS} style={{ fontFamily: "var(--crest)" }}>
                  <span className="h-1.5 w-1.5 rounded-full bg-fuchsia-500 shadow-[0_0_8px_rgba(217,70,239,0.85)]" />
                  Support
                </h3>
                <ul className="space-y-2">
                  <li><Link href="/terms?tab=about-us" className={LINK_CLS}>{LINK_DOT}{t("footer.about")}</Link></li>
                  <li><Link href="/news" className={LINK_CLS}>{LINK_DOT}{t("footer.news")}</Link></li>
                  <li><Link href="/testimonials" className={LINK_CLS}>{LINK_DOT}{t("footer.testimonials")}</Link></li>
                  <li><Link href="/help" className={LINK_CLS}>{LINK_DOT}{t("footer.helpFaq")}</Link></li>
                  <li><Link href="/contact" className={LINK_CLS}>{LINK_DOT}{t("footer.contact")}</Link></li>
                  <li><button type="button" onClick={() => setOffersOpen(true)} className={LINK_CLS}>{LINK_DOT}{t("footer.offers")}</button></li>
                  <li><button type="button" onClick={() => setCookieSettingsOpen(true)} className={LINK_CLS}>{LINK_DOT}{t("footer.cookieSettings")}</button></li>
                </ul>
              </div>

              {/* Column 3: Legal & Policies */}
              <div className="sm:col-span-2 lg:col-span-1">
                <h3 className={COL_HEADING_CLS} style={{ fontFamily: "var(--crest)" }}>
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-500 shadow-[0_0_8px_rgba(34,211,238,0.85)]" />
                  Policies
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                  <li><Link href="/terms?tab=privacy-policy" className={LINK_CLS}>{LINK_DOT}{t("footer.privacyPolicy")}</Link></li>
                  <li><Link href="/terms?tab=terms-and-conditions" className={LINK_CLS}>{LINK_DOT}{t("footer.termsConditions")}</Link></li>
                  <li><Link href="/terms?tab=refund-and-cancellation-policy" className={LINK_CLS}>{LINK_DOT}{t("footer.refundPolicy")}</Link></li>
                  <li><Link href="/terms?tab=legal-notice" className={LINK_CLS}>{LINK_DOT}{t("footer.legalNotice")}</Link></li>
                  <li><a href="/terms?tab=terms-of-festivals" className={LINK_CLS}>{LINK_DOT}{t("footer.termsOfFestivals")}</a></li>
                  <li><a href="/terms?tab=terms-of-submitters" className={LINK_CLS}>{LINK_DOT}{t("footer.termsOfCreators")}</a></li>
                  <li><a href="/terms?tab=deactivation-policy" className={LINK_CLS}>{LINK_DOT}{t("footer.deactivationPolicy")}</a></li>
                  <li><a href="/terms?tab=membership-terms" className={LINK_CLS}>{LINK_DOT}{t("footer.membershipTerms")}</a></li>
                  <li><a href="/terms?tab=data-policy" className={LINK_CLS}>{LINK_DOT}{t("footer.dataPolicy")}</a></li>
                  <li><a href="/terms?tab=pricing-policy" className={LINK_CLS}>{LINK_DOT}{t("footer.pricingPolicy")}</a></li>
                  <li><a href="/terms?tab=terms-of-use" className={LINK_CLS}>{LINK_DOT}{t("footer.termsOfUse")}</a></li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Copyright & Utility Strip */}
        <div className="mt-8 pt-6 border-t border-slate-200/80 dark:border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="font-medium text-center sm:text-left">
            © {new Date().getFullYear()} <span className="font-bold text-slate-800 dark:text-slate-200">BoxOfficeZone</span>. {t("footer.rights")}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href="mailto:support@boxofficezone.com"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 dark:border-white/10 bg-white/75 dark:bg-white/[0.04] px-3.5 py-1.5 text-[11.5px] font-semibold text-slate-600 dark:text-slate-300 hover:border-violet-400/55 dark:hover:border-cyan-400/55 hover:text-violet-700 dark:hover:text-white transition-all"
            >
              <Mail size={12} className="text-violet-500 dark:text-cyan-400" />
              support@boxofficezone.com
            </a>
            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Scroll to top"
              className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 dark:border-white/10 bg-white/75 dark:bg-white/[0.04] px-3.5 py-1.5 text-[11.5px] font-semibold text-slate-600 dark:text-slate-300 hover:border-violet-400/55 dark:hover:border-cyan-400/55 hover:text-violet-700 dark:hover:text-white hover:-translate-y-0.5 transition-all"
            >
              <ArrowUp size={12} />
              Top
            </button>
          </div>
        </div>
      </div>

      {/* Subtle architectural watermark wordmark */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none hidden md:block text-center font-serif font-bold tracking-[0.04em] leading-none text-[clamp(4.5rem,11vw,9.5rem)] text-slate-900/[0.03] dark:text-white/[0.03] -mb-14 mt-4 whitespace-nowrap"
      >
        BoxOfficeZone
      </div>
    </footer>
    {cookieSettingsOpen && <CookieSettingsModal onClose={() => setCookieSettingsOpen(false)} />}
    {offersOpen && <OffersModal key={offersAudience} isOpen onClose={() => setOffersOpen(false)} audience={offersAudience} />}
    </>
  );
}
