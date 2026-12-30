import type { Festival, FestivalAccreditation, FestivalAttachment, FestivalCategory, FestivalResult, SocialLink } from "@/lib/data";
import { effectiveStudentFee } from "@/lib/student-fee";
import { computeAutoBadge, submissionWindow } from "@/lib/festival-badge";
import { parseCurrencyCode, getCurrencySymbol as getSymbolForCode } from "@/lib/currency";
import { daysBetween } from "@/lib/date-days-until";
import { externalizeMedia } from "@/lib/media-externalize";

// Prisma Festival with every relation the public pages might need.
export type FestivalWithRelations = {
  id: string;
  slug: string;
  organizerId: string;
  name: string;
  description: string | null;
  shortDescription?: string | null;
  promoVideo?: string | null;
  isOnline: boolean;
  streamingPlatform?: string | null;
  location: string | null;
  language: string | null;
  timezone: string | null;
  badge: string;
  badgeIsManual: boolean;
  isVerified: boolean;
  isAccredited: boolean;
  membership: string;
  currency: string;
  yearsRunning: number;
  openDate: Date | null;
  submissionCloseDate: Date | null;
  notificationDate: Date | null;
  resultPublishDate: Date | null;
  eventStartDate: Date | null;
  eventEndDate: Date | null;
  fromTime: string | null;
  toTime: string | null;
  hasTickets: boolean;
  acceptSubmissions: boolean;
  acceptDonation: boolean;
  creatorCouponCode: string | null;
  creatorCouponDiscount: string | null;
  buyerCouponCode: string | null;
  buyerCouponDiscount: string | null;
  awardsDescription: string | null;
  rulesDescription: string | null;
  prospectiveAttendance: string | null;
  prospectiveSubmissions: string | null;
  prospectiveProjectsSelected: string | null;
  prospectiveAwardsPresented: string | null;
  prospectivePrizeAmount?: string | null;
  prospectiveVenues?: string | null;
  attachmentsLabel: string | null;
  coverImage: string | null;
  logo: string | null;
  tags: string[];
  eventTypes: string[];
  phone: string | null;
  email: string | null;
  address: string | null;
  website: string | null;
  companyName: string | null;
  companyRegistrationNumber: string | null;
  phoneVisibility?: string | null;
  emailVisibility?: string | null;
  websiteVisibility?: string | null;
  addressVisibility?: string | null;
  companyVisibility?: string | null;
  registrationVisibility?: string | null;
  isOnHome: boolean;
  isOnSponsoredGrid: boolean;
  sponsorshipSlots: { startAt: Date | null; endAt: Date | null }[];
  votingStartAt: Date | null;
  votingEndAt: Date | null;
  showVoting: boolean;
  categories: {
    id: string;
    name: string;
    description: string | null;
    deadlineIds: string[];
    standardFee: string | null;
    premiumFee: string | null;
    proFee: string | null;
    studentFee: string | null;
    studentOnly: boolean;
    password: string | null;
    runtimeType: string | null;
    runtimeValue: string | null;
    runtimeMax: string | null;
    projectOriginCity: string | null;
    projectOriginState: string | null;
    projectOriginCountry: string | null;
    projectTypes: string[];
    completionDate: string | null;
    deadlinePrices: {
      deadlineId: string;
      standardFee: string | null;
      premiumFee: string | null;
      proFee: string | null;
      studentFee: string | null;
    }[];
  }[];
  deadlines: { id: string; title: string; date: Date | null }[];
  venues: { name: string; city?:string|null; region?:string|null; postalCode?:string|null; country?:string|null; address: string | null; mapUrl: string | null }[];
  organizers: { name: string; designation: string | null; image: string | null }[];
  sponsors: { title: string | null; logo: string }[];
  news: { newsName: string; publisherName: string | null; thumbnailUrl: string | null; newsUrl: string | null }[];
  attachments: { title: string; url: string; type: string }[];
  // "type" is the AccreditationType slug for catalog presets, or the literal
  // "custom" for organizer-defined ones (which carry their own title/subtitle/logo).
  accreditations: { type: string; title: string | null; subtitle: string | null; logo: string | null }[];
  rules: { title: string; description: string | null }[];
  awards: { title: string; description: string | null; icon: string | null }[];
  gallery: { url: string; isFeatured?: boolean }[];
  socialLinks: { platform: string; url: string }[];
  results: {
    edition: string;
    title: string;
    description: string | null;
    image: string | null;
    selections: number;
    awards: number;
    downloadUrl: string | null;
  }[];
  reviews: {
    overall: number;
    categoryRatings: unknown;
    text: string;
    visibility: string;
    response: string | null;
    responseDate: Date | null;
    createdAt: Date;
    creator: { name: string; image: string | null };
  }[];
};

function formatDate(d: Date | null) {
  if (!d) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function daysUntil(d: Date | null) {
  if (!d) return undefined;
  const diff = daysBetween(new Date(), d);
  return diff >= 0 ? diff : undefined;
}

function getBadgeColor(badge: string) {
  switch (badge) {
    case "NEW":
    case "OPEN":
      return "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
    case "SOON":
      return "bg-amber-500/20 text-amber-400 border-amber-500/30";
    case "CLOSED":
      return "bg-red-500/20 text-red-400 border-red-500/30";
    default:
      return "bg-slate-500/20 text-slate-400 border-slate-500/30";
  }
}

function capitalizeMembership(m: string): "Free" | "Pro" | "Premium" {
  const lower = m.toLowerCase();
  if (lower === "premium") return "Premium";
  if (lower === "pro") return "Pro";
  return "Free";
}

function eventDateRange(start: Date | null, end: Date | null) {
  if (!start) return "";
  if (!end || start.getTime() === end.getTime()) return formatDate(start);
  return `${formatDate(start)} - ${formatDate(end)}`;
}

function formatFee(amount: string | null, symbol: string) {
  if (!amount || !amount.trim()) return "Free";
  return `${symbol}${amount}`;
}

function mapCategories(f: FestivalWithRelations): FestivalCategory[] {
  const symbol = getSymbolForCode(f.currency);
  return f.categories.map((cat) => {
    const applicable = f.deadlines.filter((d) => cat.deadlineIds.includes(d.id));
    return {
      id: cat.id,
      name: cat.name,
      description: cat.description ?? "",
      deadlinesTitle: "Deadlines & Rates",
      studentOnly: cat.studentOnly,
      deadlines: applicable.map((d) => {
        // A deadline uses its own override price when the organizer set one;
        // otherwise it falls back to the category's flat standard/premium/pro/
        // studentFee (the only prices that existed before per-deadline pricing).
        const override = cat.deadlinePrices.find((p) => p.deadlineId === d.id);
        const standardFee = override?.standardFee || cat.standardFee;
        const premiumFee = override?.premiumFee || cat.premiumFee;
        const proFee = override?.proFee || cat.proFee;
        const studentFee = effectiveStudentFee(cat, override);
        return {
          id: d.id,
          label: d.title,
          date: formatDate(d.date),
          fee: formatFee(standardFee, symbol),
          subPrices: [
            { label: "Standard", fee: formatFee(standardFee, symbol) },
            { label: "Pro", fee: formatFee(proFee, symbol) },
            { label: "Premium", fee: formatFee(premiumFee, symbol) },
            ...(studentFee !== null ? [{ label: "Student", fee: formatFee(studentFee, symbol) }] : []),
          ],
        };
      }),
      // Never the actual password — just whether checkout needs to collect
      // one (see /api/v1/submissions, which is the only place it's checked).
      hasPassword: !!cat.password,
      // Server checks city, country, runtime and completion year. Other
      // criteria are advisory until the project form uses matching fields.
      eligibility: {
        runtimeType: cat.runtimeType || undefined,
        runtimeValue: cat.runtimeValue || undefined,
        runtimeMax: cat.runtimeMax || undefined,
        projectOriginCity: cat.projectOriginCity || undefined,
        projectOriginState: cat.projectOriginState || undefined,
        projectOriginCountry: cat.projectOriginCountry || undefined,
        projectTypes: cat.projectTypes.length > 0 ? cat.projectTypes : undefined,
        completionDate: cat.completionDate || undefined,
      },
    };
  });
}

function mapReviews(f: FestivalWithRelations) {
  return f.reviews.map((r) => ({
    name: r.visibility === "anonymous" ? "Anonymous" : r.creator.name,
    rating: r.overall,
    text: r.text,
    date: formatDate(r.createdAt),
    avatar: r.visibility === "anonymous" ? undefined : r.creator.image ?? undefined,
    subRatings: (r.categoryRatings ?? {}) as Record<string, number>,
    response: r.response ?? undefined,
    responseDate: r.responseDate ? formatDate(r.responseDate) : undefined,
    visibility: r.visibility as "public" | "private" | "anonymous",
  }));
}

function mapResult(f: FestivalWithRelations): FestivalResult | undefined {
  const r = f.results[0];
  if (!r) return undefined;
  return {
    edition: r.edition,
    image: r.image ?? "",
    title: r.title,
    description: r.description ?? "",
    selections: r.selections,
    awards: r.awards,
    downloadUrl: r.downloadUrl ?? undefined,
    attachments: [],
  };
}


// Catalog row shape needed to render a preset accreditation badge — matches
// AccreditationType (see src/lib/accreditation-types-server.ts).
export type AccreditationCatalogEntry = {
  slug: string;
  name: string;
  subtitle: string | null;
  logo: string | null;
  accentColorFrom: string;
  accentColorTo: string;
};

/**
 * Resolves a festival's stored accreditation rows into display badges. Preset
 * rows only persist their catalog slug, so their name/subtitle/logo/colors are
 * looked up in `catalog`; "custom" rows carry everything on the row itself.
 * Returns [] unless the festival's accreditation has been admin-approved
 * (`isAccredited`) — selecting a badge alone must never surface it publicly.
 */
export function mapAccreditations(
  f: Pick<FestivalWithRelations, "isAccredited" | "accreditations">,
  catalog: AccreditationCatalogEntry[] = [],
): FestivalAccreditation[] {
  if (!f.isAccredited) return [];
  return (f.accreditations ?? []).map((a) => {
    if (a.type === "custom") {
      return {
        title: a.title ?? "Accreditation",
        subtitle: a.subtitle ?? undefined,
        logo: a.logo ?? undefined,
      };
    }
    const cat = catalog.find((c) => c.slug === a.type);
    return {
      title: cat?.name ?? a.title ?? a.type,
      subtitle: cat?.subtitle ?? a.subtitle ?? undefined,
      logo: cat?.logo ?? a.logo ?? undefined,
      accentFrom: cat?.accentColorFrom,
      accentTo: cat?.accentColorTo,
    };
  });
}

// Homepage cards need no reviews, categories, attachments or contact data.
export const FESTIVAL_CARD_SELECT = {
  id: true, slug: true, name: true, location: true, coverImage: true, logo: true,
  badge: true, badgeIsManual: true, openDate: true, submissionCloseDate: true,
  isAccredited: true, yearsRunning: true, membership: true, eventTypes: true,
  eventStartDate: true, eventEndDate: true, hasTickets: true, acceptSubmissions: true,
  deadlines: { select: { date: true } },
  sponsorshipSlots: { where: { slot: "sponsor" }, select: { startAt: true, endAt: true } },
} as const;

export type FestivalCardData = Pick<Festival,
  "id" | "slug" | "name" | "location" | "image" | "logo" | "badge" | "badgeColor" |
  "accrredited" | "yearsRunning" | "membership" | "eventTypes" | "eventDate" |
  "nextDeadline" | "isSponsored" | "hasTickets" | "submissionState" | "submissionDeadlinePassed"
>;

export function mapFestivalCard(f: Pick<FestivalWithRelations, Exclude<keyof typeof FESTIVAL_CARD_SELECT, "deadlines">> & { deadlines: { date: Date | null }[] }): FestivalCardData {
  const now = new Date();
  const { state, finalDate } = submissionWindow(f, now);
  const badge = f.badgeIsManual ? f.badge : state === "closed" ? "CLOSED" : computeAutoBadge(f.openDate, finalDate, now);
  return {
    id: f.id,
    slug: f.slug,
    name: f.name,
    location: f.location ?? "",
    badge,
    badgeColor: getBadgeColor(badge),
    image: f.coverImage ?? "",
    logo: f.logo ?? f.coverImage ?? "",
    accrredited: f.isAccredited,
    yearsRunning: f.yearsRunning,
    membership: capitalizeMembership(f.membership),
    eventTypes: f.eventTypes,
    eventDate: eventDateRange(f.eventStartDate, f.eventEndDate),
    nextDeadline: formatDate(finalDate),
    isSponsored: f.sponsorshipSlots.some(
      (s) => (!s.startAt || s.startAt <= now) && (!s.endAt || s.endAt >= now),
    ),
    hasTickets: f.hasTickets,
    submissionState: state,
    submissionDeadlinePassed: state !== "open",
  };
}

/** Maps a Prisma Festival (+ relations) into the shape the mock-data-driven public components expect. */
export function mapFestival(
  f: FestivalWithRelations,
  opts?: { accreditationCatalog?: AccreditationCatalogEntry[]; viewer?: { signedIn: boolean } },
): Festival {
  // Contact fields obey the organizer's visibility choice: "public" shows to
  // everyone, "creator" only to signed-in users, "private" to nobody. (The
  // registration number defaults to private.) Anonymous callers — the public
  // API, lists — are treated as signed-out.
  const { finalDate } = submissionWindow(f);
  const signedIn = !!opts?.viewer?.signedIn;
  const contact = <T,>(value: T | null | undefined, level: string | null | undefined, fallback: string): T | undefined => {
    const lvl = level ?? fallback;
    if (value == null || lvl === "private") return undefined;
    if (lvl === "creator" && !signedIn) return undefined;
    return value;
  };
  return externalizeMedia({
    ...mapFestivalCard(f),
    isOnline:f.isOnline,
    externalScreening:f.isOnline && f.streamingPlatform==="external",
    shortDescription:f.shortDescription??undefined, promoVideo:f.promoVideo?.startsWith("https://") ? f.promoVideo : undefined,
    category: f.categories[0]?.name ?? "",
    deadline: formatDate(finalDate),
    openDate: formatDate(f.openDate),
    tags: f.tags,
    daysLeft: daysUntil(finalDate),
    prospective: {
      attendance: f.prospectiveAttendance ?? undefined,
      submissions: f.prospectiveSubmissions ?? undefined,
      projectsSelected: f.prospectiveProjectsSelected ?? undefined,
      awardsPresented: f.prospectiveAwardsPresented ?? undefined,
      prizeAmount: f.prospectivePrizeAmount ?? undefined,
      venues: f.prospectiveVenues ?? undefined,
    },
    accreditations: mapAccreditations(f, opts?.accreditationCatalog),
    attachmentsLabel: f.attachmentsLabel ?? undefined,
    attachments: (f.attachments ?? []).map(
      (a): FestivalAttachment => ({ title: a.title, url: a.url, fileType: a.type }),
    ),
    isOnHome: f.isOnHome,
    isOnSponsoredGrid: f.isOnSponsoredGrid,
    currency: parseCurrencyCode(f.currency),
    organizerId: f.organizerId,
    // Whether the festival's own event dates have begun — used to tell
    // "submissions closed, festival about to run" apart from "submissions
    // closed and the event already happened" on the organizer-only empty state.
    eventHasStarted: f.eventStartDate ? f.eventStartDate.getTime() < Date.now() : false,
    votingStartAt: f.votingStartAt ? f.votingStartAt.toISOString() : undefined,
    votingEndAt: f.votingEndAt ? f.votingEndAt.toISOString() : undefined,
    showVoting: f.showVoting,
    acceptDonation: f.acceptDonation,
    creatorCouponCode: f.creatorCouponCode ?? undefined,
    creatorCouponDiscount: f.creatorCouponDiscount ? Number(f.creatorCouponDiscount) : undefined,
    buyerCouponCode: f.buyerCouponCode ?? undefined,
    buyerCouponDiscount: f.buyerCouponDiscount ? Number(f.buyerCouponDiscount) : undefined,
    isVerified: f.isVerified,
    fromTime: f.fromTime ?? undefined,
    toTime: f.toTime ?? undefined,
    timezone: f.timezone ?? undefined,
    language: f.language ?? undefined,
    description: f.description ?? "",
    submissionDate: formatDate(finalDate),
    notificationDate: formatDate(f.notificationDate),
    publishDate: formatDate(f.resultPublishDate),
    // Every festival-level submission deadline the organizer configured, in
    // order — the public "Important Dates" timeline reads these directly so a
    // deadline shows up whether or not it's also linked to a category.
    deadlines: f.deadlines
      .filter((d) => d.date)
      .map((d) => ({ label: d.title, date: formatDate(d.date) })),
    categories: mapCategories(f),
    result: mapResult(f),
    awards: f.awards.map((a) => ({ title: a.title, description: a.description ?? "", icon: a.icon ?? undefined })),
    awardsDescription: f.awardsDescription ?? "",
    rules: f.rules.map((r) => ({ title: r.title, description: r.description ?? "" })),
    rulesDescription: f.rulesDescription ?? "",
    gallery: f.gallery.map((g) => g.url),
    // The images shown up front: the organizer's picks (max 4), else the first 4.
    galleryFeatured: (() => {
      const picked = f.gallery.filter((g) => g.isFeatured).map((g) => g.url).slice(0, 4);
      return picked.length > 0 ? picked : f.gallery.slice(0, 4).map((g) => g.url);
    })(),
    reviews: mapReviews(f),
    socialLinks: f.socialLinks.map((s) => ({ platform: s.platform as SocialLink["platform"], url: s.url })),
    phone: contact(f.phone, f.phoneVisibility, "public"),
    email: contact(f.email, f.emailVisibility, "public"),
    address: contact(f.address, f.addressVisibility, "public"),
    website: contact(f.website, f.websiteVisibility, "public"),
    companyName: contact(f.companyName, f.companyVisibility, "public"),
    companyRegistrationNumber: contact(f.companyRegistrationNumber, f.registrationVisibility, "private"),
    venues: f.isOnline ? [] : f.venues.map(v=>({name:v.name,address:[v.address,v.city,v.region,v.postalCode,v.country].filter(Boolean).join(", ")||undefined,mapUrl:v.mapUrl??undefined})),
    organizers: f.organizers.map((o) => ({ name: o.name, designation: o.designation ?? "", image: o.image ?? undefined })),
    sponsors: f.sponsors.map((s) => ({ title: s.title ?? undefined, logo: s.logo })),
    news: f.news.map((n) => ({
      title: n.newsName,
      source: n.publisherName ?? "",
      url: n.newsUrl ?? "",
      date: "",
      imageUrl: n.thumbnailUrl ?? undefined,
    })),
    statusUpdates: [],
  });
}
