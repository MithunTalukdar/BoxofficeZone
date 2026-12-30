import { hasConfiguredDatabase } from "@/lib/db-configured";
import { prisma } from "@/lib/auth";
import { FESTIVAL_PUBLIC_INCLUDE, FESTIVAL_PUBLIC_WHERE } from "@/lib/server/public-festivals";
import { mapFestival } from "@/lib/festival-mapper";
import type { Festival } from "@/lib/data";

export type CategoryLandingSlug =
  | "film-festivals"
  | "script-contests"
  | "photography-contests"
  | "music-contests"
  | "online-festival";

export type CategoryLandingItem = { title: string; desc: string };

export type CategoryLandingContent = {
  slug: string;
  heroLabel: string;
  heroTitleLine1: string;
  heroTitleLine2: string;
  heroSubtitle: string;
  heroImage: string | null;
  heroVideo: string | null;
  aboutHeading: string;
  aboutBody: string;
  benefits: CategoryLandingItem[];
  howItWorksHeading: string;
  steps: CategoryLandingItem[];
  ctaHeading: string;
  ctaSubtitle: string;
  ctaButtonText: string;
  ctaButtonLink: string;
  ctaSecondaryText: string;
  ctaSecondaryLink: string;
  eventTypeFilter: string | null;
  onlineOnly: boolean;
};

export type CategoryLandingTranslation = Partial<{
  heroLabel: string;
  heroTitleLine1: string;
  heroTitleLine2: string;
  heroSubtitle: string;
  aboutHeading: string;
  aboutBody: string;
  benefits: CategoryLandingItem[];
  howItWorksHeading: string;
  steps: CategoryLandingItem[];
  ctaHeading: string;
  ctaSubtitle: string;
  ctaButtonText: string;
  ctaSecondaryText: string;
}>;

export type CategoryLandingTranslations = Record<string, CategoryLandingTranslation>;

export type CategoryLandingRow = CategoryLandingContent & { id: string; translations: CategoryLandingTranslations | null };

export async function getCategoryLandingPage(slug: string): Promise<CategoryLandingRow | null> {
  const row = await prisma.categoryLandingPage.findUnique({ where: { slug } });
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    heroLabel: row.heroLabel,
    heroTitleLine1: row.heroTitleLine1,
    heroTitleLine2: row.heroTitleLine2,
    heroSubtitle: row.heroSubtitle,
    heroImage: row.heroImage,
    heroVideo: row.heroVideo,
    aboutHeading: row.aboutHeading,
    aboutBody: row.aboutBody,
    benefits: (row.benefits as CategoryLandingItem[]) ?? [],
    howItWorksHeading: row.howItWorksHeading,
    steps: (row.steps as CategoryLandingItem[]) ?? [],
    ctaHeading: row.ctaHeading,
    ctaSubtitle: row.ctaSubtitle,
    ctaButtonText: row.ctaButtonText,
    ctaButtonLink: row.ctaButtonLink,
    ctaSecondaryText: row.ctaSecondaryText,
    ctaSecondaryLink: row.ctaSecondaryLink,
    eventTypeFilter: row.eventTypeFilter,
    onlineOnly: row.onlineOnly,
    translations: (row.translations as CategoryLandingTranslations | null) ?? null,
  };
}

/**
 * Merges a locale's translation overrides onto the base (English) content.
 * A missing/empty scalar or array falls back to the base field — same
 * "leave blank to inherit English" convention as Testimonial.translations.
 */
export function mergeCategoryLandingLocale(row: CategoryLandingRow, locale: string): CategoryLandingContent {
  const t = row.translations?.[locale];
  if (!t) return row;
  return {
    ...row,
    heroLabel: t.heroLabel?.trim() || row.heroLabel,
    heroTitleLine1: t.heroTitleLine1?.trim() || row.heroTitleLine1,
    heroTitleLine2: t.heroTitleLine2?.trim() || row.heroTitleLine2,
    heroSubtitle: t.heroSubtitle?.trim() || row.heroSubtitle,
    aboutHeading: t.aboutHeading?.trim() || row.aboutHeading,
    aboutBody: t.aboutBody?.trim() || row.aboutBody,
    benefits: t.benefits && t.benefits.length > 0 ? t.benefits : row.benefits,
    howItWorksHeading: t.howItWorksHeading?.trim() || row.howItWorksHeading,
    steps: t.steps && t.steps.length > 0 ? t.steps : row.steps,
    ctaHeading: t.ctaHeading?.trim() || row.ctaHeading,
    ctaSubtitle: t.ctaSubtitle?.trim() || row.ctaSubtitle,
    ctaButtonText: t.ctaButtonText?.trim() || row.ctaButtonText,
    ctaSecondaryText: t.ctaSecondaryText?.trim() || row.ctaSecondaryText,
  };
}

export async function getLocalizedCategoryLandingPage(slug: string, locale: string): Promise<CategoryLandingContent | null> {
  if (!hasConfiguredDatabase()) {
    const { categoryDefaults } = await import("./server/category-defaults");
    const content = categoryDefaults.find(page => page.slug === slug);
    return content ? { ...content, heroImage: null, heroVideo: null } : null;
  }
  const row = await getCategoryLandingPage(slug);
  if (!row) return null;
  return mergeCategoryLandingLocale(row, locale);
}

/** A handful of real, live festivals matching this category, for the "see it in action" preview. */
export async function getFeaturedFestivalsForCategory(
  eventTypeFilter: string | null,
  onlineOnly: boolean,
  limit = 3,
): Promise<Festival[]> {
  if (!hasConfiguredDatabase()) return [];
  const festivals = await prisma.festival.findMany({
    where: {
      visibility: "public",
      ...FESTIVAL_PUBLIC_WHERE,
      ...(onlineOnly ? { isOnline: true } : eventTypeFilter ? { eventTypes: { has: eventTypeFilter } } : {}),
    },
    include: FESTIVAL_PUBLIC_INCLUDE,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return festivals.map((f) => mapFestival(f));
}
