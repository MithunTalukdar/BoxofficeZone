import "dotenv/config";
import { prisma } from "../src/lib/auth";

/**
 * Seeds the Marketing Services catalog (website/email/social, for both the
 * Creator and Organizer dashboards) that used to be hardcoded in
 * MarketingPanel.tsx / OrgMarketingPanel.tsx, now that it's admin-managed
 * via AdminMarketingCatalogPanel. Safe to re-run — upserts by
 * (title, category, targetRole) since MarketingService has no slug.
 *
 * Tier prices are derived from the old mock's flat rate + the old
 * TIER_DISCOUNTS percentages (Pro -15%, Premium -25%, Student -10%) so the
 * dashboards keep showing roughly the same numbers post-migration; admins
 * can freely re-price every tier afterwards.
 */

type Unit = "day" | "week" | "month";
type Rates = Record<Unit, number>;

const TIER_PCT: Record<string, number> = { standard: 0, pro: 15, premium: 25, student: 10 };
const TIER_LABEL: Record<string, string> = { standard: "Standard", pro: "Pro", premium: "Premium", student: "Student / Indie" };

function tiersFromRates(rates: Rates, units: Unit[]) {
  return Object.entries(TIER_PCT).map(([key, pct]) => ({
    key,
    label: TIER_LABEL[key],
    prices: Object.fromEntries(units.map((u) => [u, Math.round(rates[u] * (1 - pct / 100))])),
  }));
}

type SeedService = {
  category: "website" | "email" | "social";
  targetRole: "creator" | "organizer";
  title: string;
  tagline: string;
  description: string;
  rates: Rates;
  highlights: string[];
  deliveryNotes: Record<Unit, string>;
  reachNote: string;
  slotsPerUnit: number;
  recommended?: boolean;
  sortOrder: number;
};

const UNITS: Unit[] = ["day", "week", "month"];

const CREATOR_SERVICES: SeedService[] = [
  {
    category: "email", targetRole: "creator", sortOrder: 0, recommended: true,
    title: "Programmer Email Blast",
    tagline: "Dedicated send to 50k+ festival programmers",
    description: "A fully custom email sent exclusively about your project to our verified festival programmer & industry database. You provide the copy & images — we handle delivery, targeting, and analytics.",
    rates: { day: 39, week: 139, month: 199 },
    highlights: ["Dedicated send — no other projects", "Custom subject line & HTML copy", "Filtered by genre & category", "Direct project link included", "Open-rate & click analytics report"],
    deliveryNotes: { day: "1× daily newsletter mention", week: "1× weekly digest feature", month: "1× dedicated full blast" },
    reachNote: "50,000+ programmers & industry", slotsPerUnit: 1,
  },
  {
    category: "email", targetRole: "creator", sortOrder: 1,
    title: "Press & Industry Digest Feature",
    tagline: "Featured section in our weekly industry digest",
    description: "Your project gets a highlighted branded section in BoxOfficeZone's weekly newsletter sent every Monday to programmers, press, and industry professionals.",
    rates: { day: 15, week: 69, month: 219 },
    highlights: ["Branded section with poster + logline", "Link to your project profile", "Sent every Monday morning", "Audience: programmers, press & industry", "Engagement analytics included"],
    deliveryNotes: { day: "1 daily mention in digest", week: "1 newsletter slot Mon", month: "4 newsletter slots" },
    reachNote: "30,000+ subscribers", slotsPerUnit: 2,
  },
  {
    category: "website", targetRole: "creator", sortOrder: 0, recommended: true,
    title: "Homepage Spotlight Banner",
    tagline: "Top-of-fold placement on BoxOfficeZone",
    description: "Your project banner sits at the very top of our homepage — the highest-traffic page on BoxOfficeZone, visited daily by tens of thousands of festival programmers browsing new work.",
    rates: { day: 25, week: 129, month: 349 },
    highlights: ["Top-of-fold — above the fold always", "Custom poster/banner creative accepted", "Mobile + desktop responsive", "Click-through & impression analytics", "Swap creative mid-run (1×)"],
    deliveryNotes: { day: "24h top-of-fold display", week: "7-day banner run", month: "30-day banner run" },
    reachNote: "~80,000 impressions / month", slotsPerUnit: 1,
  },
  {
    category: "website", targetRole: "creator", sortOrder: 1,
    title: "Directory Sidebar Spotlight",
    tagline: "Persistent card on Browse Projects page",
    description: "A dedicated sidebar card on the Browse Projects directory — the most trafficked page by programmers actively searching and comparing films to invite to their festival.",
    rates: { day: 15, week: 79, month: 219 },
    highlights: ["Sidebar card visible on every browse page", "Directly links to your project listing", "Category-filtered discovery page", "Impression + click tracking", "Shown to programmers in active search mode"],
    deliveryNotes: { day: "24h sidebar placement", week: "7-day sidebar slot", month: "30-day sidebar slot" },
    reachNote: "Tens of thousands of browsers daily", slotsPerUnit: 3,
  },
  {
    category: "website", targetRole: "creator", sortOrder: 2,
    title: "Sponsored Search Placement",
    tagline: "Top of project search results — always first",
    description: "Your project appears as a sponsored result at the very top of BoxOfficeZone project search — reaching festival programmers with high intent, at the moment they decide what to program.",
    rates: { day: 12, week: 69, month: 189 },
    highlights: ["Top-of-results pinned placement", "\"Sponsored\" badge with blue highlight", "Keyword targeting by genre/category", "Pause & resume anytime", "Weekly impression report"],
    deliveryNotes: { day: "24h top-of-results pin", week: "7-day sponsored tag", month: "30-day sponsored tag" },
    reachNote: "High-intent search traffic", slotsPerUnit: 4,
  },
  {
    category: "social", targetRole: "creator", sortOrder: 0, recommended: true,
    title: "Social Media Campaign Pack",
    tagline: "Posts across Instagram, X & Facebook",
    description: "Our social team creates and publishes a dedicated campaign about your project across all three major social channels — custom graphics, copy, hashtag targeting, and scheduling included.",
    rates: { day: 32, week: 129, month: 349 },
    highlights: ["Posts on Instagram, X & Facebook", "Custom branded graphics created", "Story + Reel on Instagram", "Hashtag & audience targeting", "Engagement analytics summary"],
    deliveryNotes: { day: "Same-day 3-platform post", week: "3× posts + story/reel", month: "Full monthly campaign" },
    reachNote: "Combined 200k+ followers", slotsPerUnit: 2,
  },
  {
    category: "social", targetRole: "creator", sortOrder: 1,
    title: "Industry Community Shoutout",
    tagline: "Featured in our programmer & press Discord",
    description: "Your project is pinned and announced in the BoxOfficeZone Industry Community — a network of 8,000+ festival programmers, press, and distributors actively scouting new work.",
    rates: { day: 12, week: 49, month: 129 },
    highlights: ["Pinned in Discord & community hub", "Forum + announcement post", "Poster & logline link included", "Q&A engagement with programmers", "Stays visible entire duration"],
    deliveryNotes: { day: "24h pinned announcement", week: "7-day pinned + forum post", month: "30-day pinned + 4 forum posts" },
    reachNote: "8,000+ active community members", slotsPerUnit: 5,
  },
];

const ORGANIZER_SERVICES: SeedService[] = [
  {
    category: "email", targetRole: "organizer", sortOrder: 0, recommended: true,
    title: "Filmmaker Email Blast",
    tagline: "Dedicated send to 120k+ verified filmmakers",
    description: "A fully custom email sent exclusively about your festival to our verified filmmaker database. You provide the copy & images — we handle delivery, targeting, and analytics.",
    rates: { day: 49, week: 179, month: 249 },
    highlights: ["Dedicated send — no other festivals", "Custom subject line & HTML copy", "Filtered by genre & category", "Direct submission link included", "Open-rate & click analytics report"],
    deliveryNotes: { day: "1× daily newsletter mention", week: "1× weekly digest feature", month: "1× dedicated full blast" },
    reachNote: "120,000+ filmmakers", slotsPerUnit: 1,
  },
  {
    category: "email", targetRole: "organizer", sortOrder: 1,
    title: "Weekly Spotlight Newsletter",
    tagline: "Featured section in our weekly filmmaker digest",
    description: "Your festival gets a highlighted branded section in BoxOfficeZone's weekly newsletter sent every Monday to our most active submission-ready filmmakers.",
    rates: { day: 19, week: 89, month: 279 },
    highlights: ["Branded section with logo + banner", "Deadline & submission CTA", "Sent every Monday morning", "Audience: active submitting filmmakers", "Engagement analytics included"],
    deliveryNotes: { day: "1 daily mention in digest", week: "1 newsletter slot Mon", month: "4 newsletter slots" },
    reachNote: "85,000+ subscribers", slotsPerUnit: 2,
  },
  {
    category: "website", targetRole: "organizer", sortOrder: 0, recommended: true,
    title: "Homepage Spotlight Banner",
    tagline: "Top-of-fold placement on BoxOfficeZone",
    description: "Your festival banner sits at the very top of our homepage — the highest-traffic page on BoxOfficeZone, visited daily by tens of thousands of filmmakers browsing opportunities.",
    rates: { day: 29, week: 149, month: 399 },
    highlights: ["Top-of-fold — above the fold always", "Custom banner creative accepted", "Mobile + desktop responsive", "Click-through & impression analytics", "Swap creative mid-run (1×)"],
    deliveryNotes: { day: "24h top-of-fold display", week: "7-day banner run", month: "30-day banner run" },
    reachNote: "~80,000 impressions / month", slotsPerUnit: 1,
  },
  {
    category: "website", targetRole: "organizer", sortOrder: 1,
    title: "Directory Sidebar Spotlight",
    tagline: "Persistent card on Browse Festivals page",
    description: "A dedicated sidebar card on the Browse Festivals directory — the most trafficked page by filmmakers actively searching and comparing festivals to submit to right now.",
    rates: { day: 19, week: 99, month: 279 },
    highlights: ["Sidebar card visible on every browse page", "Directly links to your festival listing", "Category-filtered discovery page", "Impression + click tracking", "Shown to filmmakers in active search mode"],
    deliveryNotes: { day: "24h sidebar placement", week: "7-day sidebar slot", month: "30-day sidebar slot" },
    reachNote: "Tens of thousands of browsers daily", slotsPerUnit: 3,
  },
  {
    category: "website", targetRole: "organizer", sortOrder: 2,
    title: "Sponsored Search Placement",
    tagline: "Top of festival search results — always first",
    description: "Your festival appears as a sponsored result at the very top of BoxOfficeZone festival search — reaching filmmakers with high intent, at the moment they decide where to submit.",
    rates: { day: 15, week: 79, month: 219 },
    highlights: ["Top-of-results pinned placement", "\"Sponsored\" badge with blue highlight", "Keyword targeting by genre/category", "Pause & resume anytime", "Weekly impression report"],
    deliveryNotes: { day: "24h top-of-results pin", week: "7-day sponsored tag", month: "30-day sponsored tag" },
    reachNote: "High-intent search traffic", slotsPerUnit: 4,
  },
  {
    category: "social", targetRole: "organizer", sortOrder: 0, recommended: true,
    title: "Social Media Campaign Pack",
    tagline: "Posts across Instagram, X & Facebook",
    description: "Our social team creates and publishes a dedicated campaign about your festival across all three major social channels — custom graphics, copy, hashtag targeting, and scheduling included.",
    rates: { day: 39, week: 149, month: 399 },
    highlights: ["Posts on Instagram, X & Facebook", "Custom branded graphics created", "Story + Reel on Instagram", "Hashtag & audience targeting", "Engagement analytics summary"],
    deliveryNotes: { day: "Same-day 3-platform post", week: "3× posts + story/reel", month: "Full monthly campaign" },
    reachNote: "Combined 200k+ followers", slotsPerUnit: 2,
  },
  {
    category: "social", targetRole: "organizer", sortOrder: 1,
    title: "Creator Community Shoutout",
    tagline: "Featured in our filmmaker Discord & forums",
    description: "Your festival is pinned and announced in the BoxOfficeZone Creator Community — a network of 12,000+ dedicated independent filmmakers actively seeking festivals to submit to.",
    rates: { day: 15, week: 59, month: 149 },
    highlights: ["Pinned in Discord & community hub", "Forum + announcement post", "Deadline & submission link", "Q&A engagement with filmmakers", "Stays visible entire duration"],
    deliveryNotes: { day: "24h pinned announcement", week: "7-day pinned + forum post", month: "30-day pinned + 4 forum posts" },
    reachNote: "12,000+ active community members", slotsPerUnit: 5,
  },
];

const CATEGORIES = [
  { key: "website", label: "Website Marketing", description: "High-visibility placements on BoxOfficeZone", iconName: "Globe", color: "#10b981", order: 0 },
  { key: "email", label: "Email Marketing", description: "Reach your audience directly in their inbox", iconName: "Mail", color: "#0177cf", order: 1 },
  { key: "social", label: "Social Marketing", description: "Campaigns across Instagram, X & Facebook", iconName: "Share2", color: "#a855f7", order: 2 },
];

async function main() {
  for (const cat of CATEGORIES) {
    await prisma.marketingServiceCategory.upsert({
      where: { key: cat.key },
      update: {},
      create: cat,
    });
  }

  const all = [...CREATOR_SERVICES, ...ORGANIZER_SERVICES];
  for (const svc of all) {
    const data = {
      category: svc.category,
      targetRole: svc.targetRole,
      title: svc.title,
      tagline: svc.tagline,
      description: svc.description,
      highlights: svc.highlights,
      images: [] as string[],
      units: UNITS,
      tiers: tiersFromRates(svc.rates, UNITS),
      deliveryNotes: svc.deliveryNotes,
      reachNote: svc.reachNote,
      slotsPerUnit: svc.slotsPerUnit,
      recommended: svc.recommended ?? false,
      isActive: true,
      sortOrder: svc.sortOrder,
    };

    const existing = await prisma.marketingService.findFirst({
      where: { title: svc.title, category: svc.category, targetRole: svc.targetRole },
      select: { id: true },
    });

    if (existing) {
      await prisma.marketingService.update({ where: { id: existing.id }, data });
    } else {
      await prisma.marketingService.create({ data });
    }
  }

  console.log(`Seeded ${all.length} marketing services (${CREATOR_SERVICES.length} creator, ${ORGANIZER_SERVICES.length} organizer).`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
