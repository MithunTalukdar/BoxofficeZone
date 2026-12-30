import { hasConfiguredDatabase } from "@/lib/db-configured";
import Navbar from "@/components/Navbar";
import Hero, { OrganizerBanner } from "@/components/Hero";
import FestivalLogos from "@/components/FestivalLogos";
import FestivalsShowcase from "@/components/FestivalsShowcase";
import FestivalSpotlight from "@/components/FestivalSpotlight";
import ProjectSpotlight from "@/components/ProjectSpotlight";
import Features from "@/components/Features";
import Partners from "@/components/Partners";
import Projects from "@/components/Projects";
import Testimonials from "@/components/Testimonials";
// import Pricing from "@/components/Pricing";
import CTABanner from "@/components/CTABanner";
import Footer from "@/components/Footer";
import LandingPageClient from "@/components/LandingPageClient";
// import PromoSlider from "@/components/PromoSlider";
import Marquee from "@/components/Marquee";
import CinemaFilmstripMarquee from "@/components/CinemaFilmstripMarquee";
import { prisma } from "@/lib/auth";
import { getPlatformSettings } from "@/lib/platform-settings";
import { normalizeHeroStats } from "@/lib/hero-stats";
import { getHomeFestivals } from "@/lib/server/home-festivals";

export default async function Home() {
  const [settings, festivals] = await Promise.all([
    hasConfiguredDatabase() ? getPlatformSettings(prisma).catch(() => null) : null,
    getHomeFestivals().catch(error => {
      console.error("Could not load homepage festivals", error);
      return { hero: [], "showcase-new": [], "showcase-upcoming": [], gallery: [] };
    }),
  ]);
  const showProjectsHomeSection = settings?.showProjectsHomeSection ?? true;
  const reelMap = new Map<string, (typeof festivals.hero)[number]>();
  for (const item of [
    ...festivals.hero,
    ...festivals["showcase-new"],
    ...festivals["showcase-upcoming"],
    ...festivals.gallery,
  ]) {
    const key = String(item?.id ?? "");
    if (key && !reelMap.has(key)) reelMap.set(key, item);
  }
  const reelFestivals = [...reelMap.values()];
  return (
    <>
      <Navbar />
      <main id="discover">
        <Hero featuredFestivals={festivals.hero} />
        {/* <PromoSlider /> */}
        <CinemaFilmstripMarquee variant="hero" festivals={reelFestivals} />
        <Marquee />
        <FestivalsShowcase
          newFestivals={festivals["showcase-new"]}
          upcomingFestivals={festivals["showcase-upcoming"]}
        />
        <FestivalSpotlight />
        <OrganizerBanner heroStats={settings ? normalizeHeroStats(settings.heroStats) : null} />
        <Features />
        <Partners />
        {showProjectsHomeSection && <ProjectSpotlight />}
        {showProjectsHomeSection && <Projects />}
        <Testimonials />
        <FestivalLogos festivals={festivals.gallery} />
        {/* <Pricing /> */}
        <CTABanner />
      </main>
      <Footer initialReelFestivals={reelFestivals} />
      <LandingPageClient />
    </>
  );
}
