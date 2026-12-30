import { z } from "zod";
import type { SocialLink } from "@/lib/data";
import type { creatorContactVisibility } from "@/lib/creators";

export const CREATOR_PROFILE_INCLUDE = {
  socialLinks: true,
  education: { orderBy: { sortOrder: "asc" as const } },
  accreditations: { orderBy: { sortOrder: "asc" as const } },
  news: { orderBy: { sortOrder: "asc" as const } },
  attachments: { orderBy: { sortOrder: "asc" as const } },
  gallery: { orderBy: { sortOrder: "asc" as const } },
};

const optionalWebLink = z.string().trim().refine((value) => {
  if (!value) return true;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) && !!url.hostname;
  } catch {
    return false;
  }
}, "Use a valid http or https link.");

const visibilitySchema = z.enum(["public", "festival", "private"]).optional();

export const creatorProfileBodySchema = z.object({
  name: z.string().optional(),
  designation: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  language: z.string().optional(),
  companyName: z.string().optional(),
  companyRegistrationNumber: z.string().optional(),
  memberSince: z.string().optional(),
  bio: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  postalCode: z.string().optional(),
  profileImage: z.string().optional(),
  bannerImage: z.string().optional(),
  showTrackRecord: z.boolean().optional(),
  showAwards: z.boolean().optional(),
  profileVisibility: z.enum(["all", "festival", "private"]).optional(),
  languages: z.array(z.string()).optional().default([]),
  showLanguagesOnBanner: z.boolean().optional(),
  contactVisibility: z
    .object({
      email: visibilitySchema,
      phone: visibilitySchema,
      company: visibilitySchema,
      registration: visibilitySchema,
      address: visibilitySchema,
      postalCode: visibilitySchema,
      city: visibilitySchema,
      country: visibilitySchema,
    })
    .optional(),
  personalDetails: z
    .object({
      birthDate: z.string().optional(),
      livesIn: z.string().optional(),
      gender: z.string().optional(),
      nationality: z.string().optional(),
      height: z.string().optional(),
      weight: z.string().optional(),
      zodiacSign: z.string().optional(),
      eyeColor: z.string().optional(),
      skinColor: z.string().optional(),
      married: z.string().optional(),
      children: z.string().optional(),
      customField: z.object({ label: z.string(), value: z.string() }).optional(),
    })
    .optional(),
  education: z
    .array(z.object({ degree: z.string(), institution: z.string(), year: z.string().optional(), fieldOfStudy: z.string().optional() }))
    .optional()
    .default([]),
  accreditations: z
    .array(z.object({ organization: z.string(), title: z.string(), date: z.string().optional(), description: z.string().optional(), country: z.string().optional() }))
    .optional()
    .default([]),
  socialLinks: z.array(z.object({
    platform: z.string(),
    url: optionalWebLink,
  })).max(10).optional().default([]),
  gallery: z.array(z.string()).optional().default([]),
  news: z
    .array(z.object({ title: z.string(), source: z.string().optional(), date: z.string().optional(), url: optionalWebLink.optional(), imageUrl: z.string().optional() }))
    .optional()
    .default([]),
  attachments: z
    .array(z.object({ title: z.string(), fileSize: z.string().optional(), fileType: z.string().optional(), url: z.string() }))
    .optional()
    .default([]),
});

export type CreatorProfileBody = z.infer<typeof creatorProfileBodySchema>;

// `username` is deliberately excluded here — profile URL changes go through
// /api/v1/creator/profile/url-change-request (see
// src/lib/server/url-change-requests.ts) instead of this general profile
// save, so a change can't get silently bundled into an unrelated edit.
export function creatorProfileScalarData(b: CreatorProfileBody) {
  const pd = b.personalDetails;
  const cv = b.contactVisibility;
  return {
    designation: b.designation || null,
    city: b.city || null,
    country: b.country || null,
    language: b.language || "English",
    companyName: b.companyName || null,
    companyRegistrationNumber: b.companyRegistrationNumber || null,
    memberSince: b.memberSince || null,
    bio: b.bio || null,
    phone: b.phone || null,
    address: b.address || null,
    postalCode: b.postalCode || null,
    profileImage: b.profileImage || null,
    bannerImage: b.bannerImage || null,
    showTrackRecord: b.showTrackRecord ?? true,
    showAwards: b.showAwards ?? true,
    profileVisibility: b.profileVisibility ?? "private",
    languages: b.languages,
    showLanguagesOnBanner: b.showLanguagesOnBanner ?? true,
    birthDate: pd?.birthDate || null,
    livesIn: pd?.livesIn || null,
    gender: pd?.gender || null,
    nationality: pd?.nationality || null,
    height: pd?.height || null,
    weight: pd?.weight || null,
    zodiacSign: pd?.zodiacSign || null,
    eyeColor: pd?.eyeColor || null,
    skinColor: pd?.skinColor || null,
    married: pd?.married || null,
    children: pd?.children || null,
    customFieldLabel: pd?.customField?.label || null,
    customFieldValue: pd?.customField?.value || null,
    emailVisibility: cv?.email ?? "public",
    phoneVisibility: cv?.phone ?? "public",
    companyVisibility: cv?.company ?? "public",
    registrationVisibility: cv?.registration ?? "public",
    addressVisibility: cv?.address ?? "public",
    postalCodeVisibility: cv?.postalCode ?? "public",
    cityVisibility: cv?.city ?? "public",
    countryVisibility: cv?.country ?? "public",
  };
}

export function creatorProfileNestedCreateData(b: CreatorProfileBody) {
  return {
    socialLinks: { create: b.socialLinks.filter((s) => s.url.trim()).map((s) => ({ platform: s.platform, url: s.url })) },
    education: {
      create: b.education
        .filter((e) => e.degree.trim() || e.institution.trim())
        .map((e, i) => ({ degree: e.degree, institution: e.institution, year: e.year || null, fieldOfStudy: e.fieldOfStudy || null, sortOrder: i })),
    },
    accreditations: {
      create: b.accreditations
        .filter((a) => a.organization.trim())
        .map((a, i) => ({ organization: a.organization, title: a.title, date: a.date || null, description: a.description || null, country: a.country || null, sortOrder: i })),
    },
    news: {
      create: b.news
        .filter((a) => a.title.trim())
        .map((a, i) => ({ title: a.title, source: a.source || null, date: a.date || null, url: a.url || null, imageUrl: a.imageUrl || null, sortOrder: i })),
    },
    attachments: {
      create: b.attachments
        .filter((a) => a.title.trim())
        .map((a, i) => ({ title: a.title, fileSize: a.fileSize || null, fileType: a.fileType || null, url: a.url, sortOrder: i })),
    },
    gallery: { create: b.gallery.filter((url) => url.trim()).map((url, i) => ({ url, sortOrder: i })) },
  };
}

const AWARD_TYPE_TO_MOCK: Record<string, "won" | "nominated" | "official-selection"> = {};
function mapAwardType(type: string | null): "won" | "nominated" | "official-selection" {
  const t = (type ?? "").toLowerCase();
  if (t.includes("win") || t === "won") return "won";
  if (t.includes("nomin")) return "nominated";
  return "official-selection";
}

type ProfileWithRelations = {
  username: string;
  designation: string | null;
  city: string | null;
  country: string | null;
  language: string | null;
  companyName: string | null;
  companyRegistrationNumber: string | null;
  memberSince: string | null;
  bio: string | null;
  phone: string | null;
  address: string | null;
  postalCode: string | null;
  profileImage: string | null;
  bannerImage: string | null;
  isVerified: boolean;
  showTrackRecord: boolean;
  showAwards: boolean;
  profileVisibility: string;
  languages: string[];
  showLanguagesOnBanner: boolean;
  birthDate: string | null;
  livesIn: string | null;
  gender: string | null;
  nationality: string | null;
  height: string | null;
  weight: string | null;
  zodiacSign: string | null;
  eyeColor: string | null;
  skinColor: string | null;
  married: string | null;
  children: string | null;
  customFieldLabel: string | null;
  customFieldValue: string | null;
  emailVisibility: string;
  phoneVisibility: string;
  companyVisibility: string;
  registrationVisibility: string;
  addressVisibility: string;
  postalCodeVisibility: string;
  cityVisibility: string;
  countryVisibility: string;
  socialLinks: { platform: string; url: string }[];
  education: { degree: string; institution: string; year: string | null; fieldOfStudy: string | null }[];
  accreditations: { organization: string; title: string; date: string | null; description: string | null; country: string | null }[];
  news: { title: string; source: string | null; date: string | null; url: string | null; imageUrl: string | null }[];
  attachments: { title: string; fileSize: string | null; fileType: string | null; url: string }[];
  gallery: { url: string }[];
};

type UserLite = { name: string; email: string; image: string | null; creatorMembership: string; createdAt: Date };

type RealProject = {
  slug: string;
  title: string;
  coverImage: string | null;
  categories: string[];
  category: string | null;
  genres: string[];
  language: string | null;
  runtime: string | null;
  country: string | null;
  projectType: string | null;
  completionYear: string | null;
  synopsis: string | null;
  profileRoles: string[];
  awards: { festival: string; category: string | null; year: string | null; type: string | null; country: string | null; place: string | null; date: string | null }[];
  credits: { role: string; name: string }[];
  specs: { label: string; value: string }[];
};

export function mapProjectToCreatorProject(p: RealProject, index: number) {
  const runtime = p.runtime ?? "";
  return {
    id: index,
    title: p.title,
    slug: p.slug,
    coverImage: p.coverImage ?? "",
    category: p.categories[0] ?? p.category ?? "",
    genre: p.genres[0] ?? "",
    language: p.language ?? "",
    duration: runtime ? (/^\d+$/.test(runtime) ? `${runtime} min` : runtime) : "",
    country: p.country ?? "",
    projectType: p.projectType ?? "",
    completionYear: p.completionYear ?? "",
    description: p.synopsis ?? "",
    profileRoles: p.profileRoles,
    awards: p.awards.map((a) => ({
      festival: a.festival,
      category: a.category ?? "",
      year: a.year ?? "",
      type: mapAwardType(a.type),
      country: a.country ?? undefined,
      place: a.place ?? undefined,
      date: a.date ?? undefined,
    })),
    credits: p.credits.map((c) => ({ role: c.role, name: c.name })),
    specs: p.specs.map((s) => ({ label: s.label, value: s.value })),
  };
}

function isContactFieldVisible(level: string, viewer: { isOwner: boolean; isOrganizer: boolean }) {
  if (viewer.isOwner) return true;
  if (level === "festival") return viewer.isOrganizer;
  return level === "public";
}

export function mapCreatorProfileToPublic(
  profile: ProfileWithRelations,
  user: UserLite,
  stats: { totalSubmissions: number; totalAwards: number; totalOfficialSelections: number },
  projects: ReturnType<typeof mapProjectToCreatorProject>[],
  // Defaults to "owner" semantics (show everything) so the dashboard's own
  // GET/PUT /api/v1/creator/profile — which always calls this for the
  // signed-in creator's own row — doesn't need to pass anything. The public
  // /api/v1/creators/[username] route passes the real resolved viewer.
  viewer: { isOwner: boolean; isOrganizer: boolean } = { isOwner: true, isOrganizer: false },
) {
  const contactField = <T,>(level: string, value: T, empty: T) => (isContactFieldVisible(level, viewer) ? value : empty);
  return {
    id: 0,
    username: profile.username,
    name: user.name,
    profileImage: profile.profileImage || user.image || "",
    bannerImage: profile.bannerImage || "",
    bio: profile.bio || "",
    designation: profile.designation || "",
    country: contactField(profile.countryVisibility, profile.country || "", ""),
    countryCode: "",
    city: contactField(profile.cityVisibility, profile.city || "", ""),
    memberSince: profile.memberSince || String(user.createdAt.getFullYear()),
    isVerified: profile.isVerified,
    showTrackRecord: profile.showTrackRecord,
    showAwards: profile.showAwards,
    profileVisibility: profile.profileVisibility as "all" | "festival" | "private",
    languages: profile.languages,
    showLanguagesOnBanner: profile.showLanguagesOnBanner,
    isProMember: user.creatorMembership !== "free",
    membership: user.creatorMembership === "free" ? undefined : ((user.creatorMembership.charAt(0).toUpperCase() + user.creatorMembership.slice(1)) as "Pro" | "Premium"),
    totalSubmissions: stats.totalSubmissions,
    totalAwards: stats.totalAwards,
    totalOfficialSelections: stats.totalOfficialSelections,
    socialLinks: profile.socialLinks.map((s) => ({ platform: s.platform, url: s.url })) as SocialLink[],
    projects,
    language: profile.language || "English",
    gallery: profile.gallery.map((g) => g.url),
    news: profile.news.map((a) => ({
      title: a.title,
      source: a.source ?? "",
      date: a.date ?? "",
      url: a.url ?? "",
      imageUrl: a.imageUrl ?? "",
    })),
    attachments: (viewer.isOwner ? profile.attachments : []).map((a) => ({
      title: a.title,
      fileSize: a.fileSize ?? undefined,
      fileType: a.fileType ?? undefined,
      url: a.url,
    })),
    education: profile.education.map((e) => ({
      degree: e.degree,
      institution: e.institution,
      year: e.year ?? "",
      fieldOfStudy: e.fieldOfStudy ?? undefined,
    })),
    accreditations: profile.accreditations.map((a) => ({
      organization: a.organization,
      title: a.title,
      date: a.date ?? undefined,
      description: a.description ?? undefined,
      country: a.country ?? undefined,
    })),
    personalDetails: {
      birthDate: profile.birthDate ?? "",
      livesIn: profile.livesIn ?? "",
      gender: profile.gender ?? "",
      nationality: profile.nationality ?? "",
      height: profile.height ?? "",
      weight: profile.weight ?? "",
      zodiacSign: profile.zodiacSign ?? "",
      eyeColor: profile.eyeColor ?? "",
      skinColor: profile.skinColor ?? "",
      married: profile.married ?? "",
      children: profile.children ?? "",
      ...(profile.customFieldLabel ? { customField: { label: profile.customFieldLabel, value: profile.customFieldValue ?? "" } } : {}),
    },
    companyName: contactField(profile.companyVisibility, profile.companyName ?? undefined, undefined),
    companyRegistrationNumber: viewer.isOwner ? profile.companyRegistrationNumber ?? undefined : undefined,
    address: viewer.isOwner ? profile.address ?? undefined : undefined,
    postalCode: viewer.isOwner ? profile.postalCode ?? undefined : undefined,
    email: viewer.isOwner ? user.email : undefined,
    phone: viewer.isOwner ? profile.phone ?? undefined : undefined,
    contactVisibility: {
      email: profile.emailVisibility,
      phone: profile.phoneVisibility,
      company: profile.companyVisibility,
      registration: profile.registrationVisibility,
      address: profile.addressVisibility,
      postalCode: profile.postalCodeVisibility,
      city: profile.cityVisibility,
      country: profile.countryVisibility,
    } as creatorContactVisibility,
  };
}

export function canViewCreatorProfile(visibility: string, viewer: { isOwner: boolean; isOrganizer: boolean }) {
  return viewer.isOwner || visibility === "all" || (visibility === "festival" && viewer.isOrganizer);
}

export function slugifyUsername(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
