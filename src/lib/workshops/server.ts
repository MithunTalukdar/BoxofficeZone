import crypto from "node:crypto";
import { headers } from "next/headers";
import { auth, prisma } from "@/lib/auth";
import { safeJsonParse } from "./constants";

export function slugifyWorkshopTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 56);
  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base || "workshop"}-${suffix}`;
}

export function generateWorkshopTicketCode(): string {
  return `BOZ-WS-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

export function generateWorkshopQrCode(): string {
  return `BOZQR-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
}

export function generateWorkshopCertificateNumber(): string {
  const year = new Date().getUTCFullYear();
  return `BOZ-CERT-${year}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

export async function getSessionUser() {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user || session.user.suspended) return null;
  return session.user as {
    id: string;
    name?: string | null;
    email?: string | null;
    isAdmin?: boolean;
    isSuperAdmin?: boolean;
    role?: string | null;
  };
}

export async function computeTicketSoldMap(
  tx: Pick<typeof prisma, "workshopBooking">,
  workshopId: string
): Promise<Map<string, number>> {
  const rows = await tx.workshopBooking.groupBy({
    by: ["ticketTypeId"],
    where: {
      workshopId,
      status: { in: ["confirmed", "pending_payment"] },
    },
    _sum: { seats: true },
  });
  const map = new Map<string, number>();
  for (const r of rows) {
    map.set(r.ticketTypeId, r._sum.seats ?? 0);
  }
  return map;
}

export function serializeWorkshopPublic(
  workshop: {
    id: string;
    slug: string;
    status: string;
    title: string;
    description: string;
    learningObjectives: string;
    whatYouWillLearn: string;
    topicsCovered: string;
    rulesAndRegulations: string;
    category: string;
    subject: string;
    formatType: string;
    skillLevel: string;
    mode: string;
    targetAudience: string;
    deliveryStyle: string;
    prerequisiteRequired: boolean;
    prerequisiteDetails: string | null;
    coverImage: string | null;
    promoMediaUrl: string | null;
    galleryJson: string;
    speakersJson: string;
    minAge: number | null;
    language: string;
    instructorIsDelivering: boolean;
    hasGuestSpeakers: boolean;
    hasAssignments: boolean;
    hasFeedback: boolean;
    hasQaSession: boolean;
    hasRecordings: boolean;
    hasLearningMaterials: boolean;
    certificateIncluded: boolean;
    certificateType: string;
    certificateRule: string;
    minAttendancePct: number;
    venueName: string | null;
    venueAddress: string | null;
    timezone: string;
    durationMinutes: number;
    startAt: Date | null;
    endAt: Date | null;
    registrationCloseAt: Date | null;
    currency: string;
    createdAt: Date;
    publishedAt: Date | null;
    provider?: {
      id: string;
      displayName: string;
      providerType: string;
      designation: string | null;
      bio: string | null;
      profileImage: string | null;
      websiteUrl: string | null;
      verificationStatus: string;
    };
    sessions?: Array<{
      id: string;
      title: string;
      description: string | null;
      startAt: Date;
      endAt: Date;
      venueNote: string | null;
      sortOrder: number;
    }>;
    ticketTypes?: Array<{
      id: string;
      name: string;
      description: string | null;
      price: unknown;
      currency: string;
      capacity: number;
      maxPerBooking: number;
      allowTransfer: boolean;
      isGroupTier: boolean;
      saleStartAt: Date | null;
      saleEndAt: Date | null;
    }>;
  },
  soldByTicket: Map<string, number>,
  reviewStats?: { count: number; avgRating: number | null }
) {
  const ticketTypes = (workshop.ticketTypes ?? []).map((tt) => {
    const sold = soldByTicket.get(tt.id) ?? 0;
    const remaining = Math.max(0, tt.capacity - sold);
    return {
      id: tt.id,
      name: tt.name,
      description: tt.description,
      price: Number(tt.price),
      currency: tt.currency,
      capacity: tt.capacity,
      sold,
      remaining,
      maxPerBooking: tt.maxPerBooking,
      allowTransfer: tt.allowTransfer,
      isGroupTier: tt.isGroupTier,
      saleStartAt: tt.saleStartAt?.toISOString() ?? null,
      saleEndAt: tt.saleEndAt?.toISOString() ?? null,
    };
  });
  const totalCapacity = ticketTypes.reduce((acc, tt) => acc + tt.capacity, 0);
  const totalSold = ticketTypes.reduce((acc, tt) => acc + tt.sold, 0);
  const minPrice = ticketTypes.length > 0 ? Math.min(...ticketTypes.map((tt) => tt.price)) : 0;

  return {
    id: workshop.id,
    slug: workshop.slug,
    status: workshop.status,
    title: workshop.title,
    description: workshop.description,
    learningObjectives: workshop.learningObjectives,
    whatYouWillLearn: workshop.whatYouWillLearn,
    topicsCovered: workshop.topicsCovered,
    rulesAndRegulations: workshop.rulesAndRegulations,
    category: workshop.category,
    subject: workshop.subject,
    formatType: workshop.formatType,
    skillLevel: workshop.skillLevel,
    mode: workshop.mode,
    targetAudience: workshop.targetAudience,
    deliveryStyle: workshop.deliveryStyle,
    prerequisiteRequired: workshop.prerequisiteRequired,
    prerequisiteDetails: workshop.prerequisiteDetails,
    coverImage: workshop.coverImage,
    promoMediaUrl: workshop.promoMediaUrl,
    gallery: safeJsonParse<string[]>(workshop.galleryJson, []),
    speakers: safeJsonParse<Array<{ name: string; designation?: string; image?: string }>>(workshop.speakersJson, []),
    minAge: workshop.minAge,
    language: workshop.language,
    instructorIsDelivering: workshop.instructorIsDelivering,
    hasGuestSpeakers: workshop.hasGuestSpeakers,
    hasAssignments: workshop.hasAssignments,
    hasFeedback: workshop.hasFeedback,
    hasQaSession: workshop.hasQaSession,
    hasRecordings: workshop.hasRecordings,
    hasLearningMaterials: workshop.hasLearningMaterials,
    certificateIncluded: workshop.certificateIncluded,
    certificateType: workshop.certificateType,
    certificateRule: workshop.certificateRule,
    minAttendancePct: workshop.minAttendancePct,
    venueName: workshop.venueName,
    venueAddress: workshop.venueAddress,
    timezone: workshop.timezone,
    durationMinutes: workshop.durationMinutes,
    startAt: workshop.startAt?.toISOString() ?? null,
    endAt: workshop.endAt?.toISOString() ?? null,
    registrationCloseAt: workshop.registrationCloseAt?.toISOString() ?? null,
    currency: workshop.currency,
    minPrice,
    totalCapacity,
    totalSold,
    availableSeats: Math.max(0, totalCapacity - totalSold),
    publishedAt: workshop.publishedAt?.toISOString() ?? null,
    createdAt: workshop.createdAt.toISOString(),
    provider: workshop.provider
      ? {
          id: workshop.provider.id,
          displayName: workshop.provider.displayName,
          providerType: workshop.provider.providerType,
          designation: workshop.provider.designation,
          bio: workshop.provider.bio,
          profileImage: workshop.provider.profileImage,
          websiteUrl: workshop.provider.websiteUrl,
          verificationStatus: workshop.provider.verificationStatus,
        }
      : null,
    sessions: (workshop.sessions ?? []).map((s) => ({
      id: s.id,
      title: s.title,
      description: s.description,
      startAt: s.startAt.toISOString(),
      endAt: s.endAt.toISOString(),
      venueNote: s.venueNote,
      sortOrder: s.sortOrder,
    })),
    ticketTypes,
    reviewCount: reviewStats?.count ?? 0,
    avgRating: reviewStats?.avgRating ?? null,
  };
}
