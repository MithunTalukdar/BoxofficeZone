import { projectMediaLink } from "@/lib/project-media-link";
import { z } from "zod";
import type { Project, ProjectAward, SocialLink } from "@/lib/data";
import { isImageUrl } from "@/lib/local-media";
import { isSafeExternalUrl } from "@/lib/url-safety";
import { externalizeMedia } from "@/lib/media-externalize";

// Same `http(s)://` allowlist used at render time — an empty string is left
// alone (fields below are optional and default to unset), but a non-empty
// value must be a safe, well-formed URL.
const safeUrlSchema = z
  .string()
  .optional()
  .refine((v) => !v || isSafeExternalUrl(v), {
    message: "Must be a valid http:// or https:// URL.",
  });

const projectMediaSchema = z.string().trim().optional().refine((value) => !value || !!projectMediaLink(value), {
  message: "Enter a media URL without HTML or account credentials.",
});

export const socialLinkSchema = z.object({
  platform: z.string(),
  url: z.string().refine((v) => !v || isSafeExternalUrl(v), {
    message: "Must be a valid http:// or https:// URL.",
  }),
});
export const creditSchema = z.object({ role: z.string(), name: z.string() });
export const specSchema = z.object({ key: z.string(), value: z.string() });
export const awardSchema = z.object({
  festival: z.string(),
  category: z.string().optional(),
  year: z.string().optional(),
  type: z.string().optional(),
  country: z.string().optional(),
  place: z.string().optional(),
  date: z.string().optional(),
});
export const accreditationSchema = z.object({
  organization: z.string(),
  title: z.string().optional(),
  date: z.string().optional(),
  description: z.string().optional(),
  country: z.string().optional(),
});
export const newsSchema = z.object({
  newsName: z.string(),
  publisherName: z.string().optional(),
  thumbnailUrl: z.string().optional(),
  newsUrl: z.string().optional(),
});
export const mediaItemSchema = z.object({
  type: z.enum(["file", "link"]).optional().default("link"),
  url: z.string(),
  name: z.string().optional(),
  title: z.string().optional(),
});

export const projectEditSchema = z.object({
  title: z.string().min(1),
  category: z.string().optional(),
  projectType: z.string().optional(),
  completionYear: z.string().optional(),
  categories: z.array(z.string()).optional().default([]),
  genres: z.array(z.string()).optional().default([]),
  profileRoles: z.array(z.string()).optional().default([]),
  runtime: z.string().optional(),
  country: z.string().optional(),
  language: z.string().optional(),
  city: z.string().optional(),
  synopsis: z.string().optional(),
  titleOriginal: z.string().optional(),
  hasOriginalTitle: z.boolean().optional().default(false),
  showOriginalTitle: z.boolean().optional().default(true),
  synopsisOriginal: z.string().optional(),
  hasOriginalSynopsis: z.boolean().optional().default(false),
  showOriginalSynopsis: z.boolean().optional().default(true),
  projectWebsite: safeUrlSchema,
  posterUrl: z.string().optional(),
  coverPhotoUrl: z.string().optional(),
  trailerUrl: projectMediaSchema,
  mainProjectUrl: projectMediaSchema,
  // Populated by the client from the /api/v1/creator/video-upload response
  // right after a successful video upload — absent (not just falsy) means
  // "leave whatever's already saved alone" (see projectScalarData below),
  // so editing unrelated fields never wipes a previously-recorded size.
  trailerSizeMB: z.number().nonnegative().optional(),
  mainFileSizeMB: z.number().nonnegative().optional(),
  socialLinks: z.array(socialLinkSchema).optional().default([]),
  credits: z.array(creditSchema).optional().default([]),
  specs: z.array(specSchema).optional().default([]),
  awards: z.array(awardSchema).optional().default([]),
  accreditations: z.array(accreditationSchema).optional().default([]),
  news: z.array(newsSchema).optional().default([]),
  galleryItems: z.array(mediaItemSchema).optional().default([]),
  attachmentItems: z.array(mediaItemSchema).optional().default([]),
  visibility: z.enum(["public", "private", "draft", "festival"]).optional().default("draft"),
  filePrivacy: z.enum(["public", "private", "festival", "password"]).optional().default("public"),
  filePassword: z.string().optional(),
  downloadPermission: z.enum(["request", "allow"]).optional().default("request"),
});

export const projectBodySchema = projectEditSchema.refine((project) => project.filePrivacy !== "password" || !!project.filePassword?.trim(), {
  path: ["filePassword"],
  message: "Enter a project password.",
});

export type ProjectBody = z.infer<typeof projectBodySchema>;

export function projectScalarData(b: ProjectBody) {
  return {
    title: b.title,
    category: b.category ?? undefined,
    projectType: b.projectType || null,
    completionYear: b.completionYear || null,
    categories: b.categories,
    genres: b.genres,
    profileRoles: b.profileRoles,
    runtime: b.runtime || null,
    country: b.country || null,
    language: b.language || null,
    city: b.city || null,
    synopsis: b.synopsis || null,
    titleOriginal: b.titleOriginal || null,
    hasOriginalTitle: b.hasOriginalTitle,
    showOriginalTitle: b.showOriginalTitle,
    synopsisOriginal: b.synopsisOriginal || null,
    hasOriginalSynopsis: b.hasOriginalSynopsis,
    showOriginalSynopsis: b.showOriginalSynopsis,
    projectWebsite: b.projectWebsite || null,
    coverImage: b.posterUrl || null,
    bannerImage: b.coverPhotoUrl || null,
    trailerUrl: b.trailerUrl || null,
    mainProjectUrl: b.mainProjectUrl || null,
    // Force to 0 when the field is cleared (frees the quota it counted
    // toward); otherwise pass through whatever the client sent, or — if it
    // sent nothing — `undefined` so Prisma leaves the existing value alone
    // rather than wiping a previously-recorded size on an unrelated edit.
    trailerSizeMB: b.trailerUrl ? b.trailerSizeMB : 0,
    mainFileSizeMB: b.mainProjectUrl ? b.mainFileSizeMB : 0,
    visibility: b.visibility,
    filePrivacy: b.filePrivacy,
    downloadPermission: b.downloadPermission,
  };
}

export function projectNestedCreateData(b: ProjectBody) {
  return {
    socialLinks: { create: b.socialLinks.map((s) => ({ platform: s.platform, url: s.url })) },
    credits: { create: b.credits.map((c, i) => ({ role: c.role, name: c.name, sortOrder: i })) },
    specs: { create: b.specs.map((s, i) => ({ label: s.key, value: s.value, sortOrder: i })) },
    awards: { create: b.awards.map((a, i) => ({ ...a, sortOrder: i })) },
    accreditations: { create: b.accreditations.map((a, i) => ({ ...a, sortOrder: i })) },
    news: { create: b.news.map((a, i) => ({ ...a, sortOrder: i })) },
    gallery: {
      create: b.galleryItems.map((g, i) => ({ url: g.url, type: g.type, name: g.name || g.title || null, sortOrder: i })),
    },
    attachments: {
      create: b.attachmentItems.map((a, i) => ({
        title: a.title || a.name || "Attachment",
        url: a.url,
        fileType: a.type,
        sortOrder: i,
      })),
    },
  };
}

export const PROJECT_FULL_INCLUDE = {
  credits: { orderBy: { sortOrder: "asc" as const } },
  specs: { orderBy: { sortOrder: "asc" as const } },
  awards: { orderBy: { sortOrder: "asc" as const } },
  gallery: { orderBy: { sortOrder: "asc" as const } },
  attachments: { orderBy: { sortOrder: "asc" as const } },
  news: { orderBy: { sortOrder: "asc" as const } },
  accreditations: { orderBy: { sortOrder: "asc" as const } },
  socialLinks: true,
  // Only the "sponsor" subcategory drives the "SPONSORED" badge — presence
  // (permanent or currently within its window) is checked in the mapper.
  sponsorshipSlots: { where: { slot: "sponsor" }, select: { startAt: true, endAt: true } },
};

export type ProjectWithRelations = {
  id: string;
  creatorId: string;
  slug: string;
  title: string;
  category: string | null;
  projectType: string | null;
  completionYear: string | null;
  categories: string[];
  genres: string[];
  profileRoles: string[];
  runtime: string | null;
  country: string | null;
  language: string | null;
  city: string | null;
  synopsis: string | null;
  titleOriginal: string | null;
  hasOriginalTitle: boolean;
  showOriginalTitle: boolean;
  synopsisOriginal: string | null;
  hasOriginalSynopsis: boolean;
  showOriginalSynopsis: boolean;
  projectWebsite: string | null;
  coverImage: string | null;
  bannerImage: string | null;
  trailerUrl: string | null;
  mainProjectUrl: string | null;
  visibility: string;
  filePrivacy: string;
  filePassword: string | null;
  downloadPermission: string;
  sponsorshipSlots: { startAt: Date | null; endAt: Date | null }[];
  createdAt: Date;
  updatedAt: Date;
  credits: { role: string; name: string }[];
  specs: { label: string; value: string }[];
  awards: { festival: string; category: string | null; year: string | null; type: string | null; country: string | null; place: string | null; date: string | null }[];
  gallery: { url: string; type: string; name: string | null }[];
  attachments: { title: string; url: string; fileSize: string | null; fileType: string | null }[];
  news: { newsName: string; publisherName: string | null; thumbnailUrl: string | null; newsUrl: string | null }[];
  accreditations: { organization: string; title: string | null; date: string | null; description: string | null; country: string | null }[];
  socialLinks: { platform: string; url: string }[];
};

type CreatorInfo = {
  name: string;
  image: string | null;
  creatorMembership: string;
  creatorProfile: {
    profileVisibility: string;
    cityVisibility: string;
    countryVisibility: string;
    username: string;
    designation: string | null;
    city: string | null;
    country: string | null;
    profileImage: string | null;
    bio: string | null;
    isVerified: boolean;
  } | null;
};

function findCredit(credits: { role: string; name: string }[], match: string) {
  return credits.find((c) => c.role.toLowerCase().includes(match))?.name ?? "";
}

function findSpec(specs: { label: string; value: string }[], match: string) {
  return specs.find((s) => s.label.toLowerCase().includes(match))?.value ?? "";
}

/**
 * Maps a DB-backed project + its creator into the same `Project` shape used by
 * the static mock catalogue, so the public /projects/[slug] page can render
 * real creator-submitted projects through the existing ProjectPageClient.
 */
export function mapDbProjectToPublicProject(
  p: ProjectWithRelations,
  creator: CreatorInfo,
): Project {
  const profile = creator.creatorProfile?.profileVisibility === "all" ? creator.creatorProfile : null;
  const membership = creator.creatorMembership === "premium" ? "Premium" : creator.creatorMembership === "pro" ? "Pro" : "Free";
  const now = new Date();
  const isSponsored = p.sponsorshipSlots.some(
    (s) => (!s.startAt || s.startAt <= now) && (!s.endAt || s.endAt >= now),
  );

  return externalizeMedia({
    id: p.id,
    creatorId: p.creatorId,
    title: p.title,
    coverImage: p.coverImage ?? "",
    creatorName: creator.name,
    category: p.categories[0] ?? p.projectType ?? "Film",
    projectType: p.projectType ?? "",
    isVerified: profile?.isVerified ?? false,
    membership,
    duration: p.runtime ? `${p.runtime} min` : "",
    language: p.language ?? "",
    country: p.country ?? "",
    city: p.city ?? "",
    tags: p.genres,
    description: p.synopsis ?? "",
    isSponsored,
    slug: p.slug,
    about: p.synopsis ?? "",
    titleOriginal: p.titleOriginal ?? undefined,
    hasOriginalTitle: p.hasOriginalTitle,
    showOriginalTitle: p.showOriginalTitle,
    synopsisOriginal: p.synopsisOriginal ?? undefined,
    hasOriginalSynopsis: p.hasOriginalSynopsis,
    showOriginalSynopsis: p.showOriginalSynopsis,
    creatorAvatar: profile?.profileImage || (profile ? creator.image : "") || "",
    creatorBio: profile?.bio ?? "",
    creatorDesignation: profile?.designation ?? "",
    creatorPlace: [profile?.cityVisibility === "public" && profile.city, profile?.countryVisibility === "public" && profile.country].filter(Boolean).join(", "),
    directedBy: findCredit(p.credits, "director"),
    producedBy: findCredit(p.credits, "producer"),
    completionYear: p.completionYear ?? "",
    aspectRatio: findSpec(p.specs.map((s) => ({ label: s.label, value: s.value })), "aspect"),
    colorGrading: findSpec(p.specs.map((s) => ({ label: s.label, value: s.value })), "color"),
    soundMix: findSpec(p.specs.map((s) => ({ label: s.label, value: s.value })), "sound"),
    format: findSpec(p.specs.map((s) => ({ label: s.label, value: s.value })), "format"),
    credits: p.credits,
    specs: p.specs.map((s) => ({ label: s.label, value: s.value })),
    awards: p.awards.map((a) => ({
      festival: a.festival,
      category: a.category ?? "",
      year: a.year ?? "",
      type: (["won", "nominated", "official-selection"].includes(a.type ?? "")
        ? a.type
        : "official-selection") as ProjectAward["type"],
      country: a.country ?? undefined,
      place: a.place ?? undefined,
      date: a.date ?? undefined,
    })),
    gallery: p.gallery.map((g) => g.url),
    // An uploaded image renders as a still on the project page; anything else
    // (a Vimeo/YouTube link, an uploaded video) renders in a player.
    previewType: p.mainProjectUrl ? (isImageUrl(p.mainProjectUrl) ? "photo" : "video") : "photo",
    // Catalogue cards never grant file access. The detail route signs after authorization.
    mainProjectUrl: "",
    trailerUrl: p.trailerUrl ?? "",
    trailerType: isImageUrl(p.trailerUrl) ? "photo" : "video",
    trailerTitle: "",
    news: p.news.map((a) => ({
      title: a.newsName,
      source: a.publisherName ?? "",
      url: a.newsUrl ?? "",
      date: "",
      imageUrl: a.thumbnailUrl ?? undefined,
    })),
    attachments: (p.filePrivacy === "public" ? p.attachments : []).map((a) => ({
      title: a.title,
      url: a.url,
      fileSize: a.fileSize ?? undefined,
      fileType: a.fileType ?? undefined,
    })),
    projectWebsite: p.projectWebsite ?? "",
    socialLinks: p.socialLinks.map((s) => ({ platform: s.platform as SocialLink["platform"], url: s.url })),
    creatorUsername: profile?.username,
  });
}

export function mapProjectForDisplay(
  p: ProjectWithRelations,
  stats: { submissions: number; selections: number; finalists: number; honorableMentions: number; withdrawn: number; notSelected: number },
  lock: { locked: boolean; lockedUntil: string | null; festivalNames: string[] } = { locked: false, lockedUntil: null, festivalNames: [] },
) {
  return {
    id: p.id,
    locked: lock.locked,
    lockedUntil: lock.lockedUntil,
    lockedFestivalNames: lock.festivalNames,
    slug: p.slug,
    title: p.title,
    type: p.projectType ?? "",
    genre: p.genres,
    runtime: p.runtime ?? "",
    country: p.country ?? "",
    year: p.completionYear ?? "",
    synopsis: p.synopsis ?? "",
    language: p.language ?? "",
    city: p.city ?? "",
    category: p.categories,
    profileRoles: p.profileRoles,
    projectWebsite: p.projectWebsite ?? "",
    titleOriginal: p.titleOriginal ?? "",
    hasOriginalTitle: p.hasOriginalTitle,
    showOriginalTitle: p.showOriginalTitle,
    synopsisOriginal: p.synopsisOriginal ?? "",
    hasOriginalSynopsis: p.hasOriginalSynopsis,
    showOriginalSynopsis: p.showOriginalSynopsis,
    credits: p.credits,
    awards: p.awards,
    specs: p.specs.map((s) => ({ key: s.label, value: s.value })),
    screenerUrl: p.mainProjectUrl ?? "",
    trailerUrl: p.trailerUrl ?? "",
    websiteUrl: p.projectWebsite ?? "",
    filePrivacy: p.filePrivacy,
    projectSlug: p.slug,
    downloadPermission: p.downloadPermission,
    status: p.visibility === "public" ? "Public" : p.visibility === "draft" ? "Draft" : "Private",
    visibility: p.visibility === "public" ? "Public" : "Private",
    posterUrl: p.coverImage ?? "",
    bannerImage: p.bannerImage ?? "",
    additionalImages: p.gallery.map((g) => g.url),
    socialLinks: p.socialLinks,
    attachments: p.attachments.map((a, i) => ({
      id: Date.now() + i,
      type: (a.fileType === "file" ? "file" : "link") as "file" | "link",
      url: a.url,
      name: a.title,
      title: a.title,
    })),
    news: p.news.map((a, i) => ({
      id: Date.now() + i,
      newsName: a.newsName,
      publisherName: a.publisherName ?? "",
      thumbnailUrl: a.thumbnailUrl ?? "",
      newsUrl: a.newsUrl ?? "",
    })),
    ...stats,
  };
}
