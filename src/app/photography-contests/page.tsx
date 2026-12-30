import type { Metadata } from "next";
import { cookies } from "next/headers";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import CategoryLandingClient from "@/components/category-landing/CategoryLandingClient";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isSupportedLocale } from "@/lib/i18n";
import { getLocalizedCategoryLandingPage, getFeaturedFestivalsForCategory } from "@/lib/category-landing-server";

const SLUG = "photography-contests";

async function loadContent() {
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get(LOCALE_COOKIE)?.value;
  const locale = isSupportedLocale(localeCookie) ? localeCookie! : DEFAULT_LOCALE;
  return getLocalizedCategoryLandingPage(SLUG, locale);
}

export async function generateMetadata(): Promise<Metadata> {
  const content = await loadContent();
  if (!content) return {};
  return {
    title: `${content.heroTitleLine1} ${content.heroTitleLine2} — BoxOfficeZone`,
    description: content.heroSubtitle,
  };
}

export default async function PhotographyContestsPage() {
  const content = await loadContent();
  if (!content) return null;
  const featuredFestivals = await getFeaturedFestivalsForCategory(content.eventTypeFilter, content.onlineOnly);

  return (
    <>
      <Navbar />
      <CategoryLandingClient content={content} featuredFestivals={featuredFestivals} accent="#7c3aed" />
      <Footer />
    </>
  );
}
