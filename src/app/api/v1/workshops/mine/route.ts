import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { DEFAULT_WORKSHOP_COMMISSION } from "@/lib/workshops/constants";
import { computeTicketSoldMap, getSessionUser, serializeWorkshopPublic, slugifyWorkshopTitle } from "@/lib/workshops/server";
import { createWorkshopSchema } from "@/lib/workshops/validation";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in required." } }, { status: 401, headers: NO_STORE });
  }

  const workshops = await prisma.workshop.findMany({
    where: { organizerUserId: user.id },
    include: {
      provider: {
        select: {
          id: true,
          displayName: true,
          providerType: true,
          designation: true,
          bio: true,
          profileImage: true,
          websiteUrl: true,
          verificationStatus: true,
        },
      },
      sessions: { orderBy: { sortOrder: "asc" } },
      ticketTypes: { orderBy: { sortOrder: "asc" } },
    },
    orderBy: { updatedAt: "desc" },
  });

  const data = await Promise.all(
    workshops.map(async (ws) => {
      const [soldMap, bookingAgg, attendeeCount, checkedInCount, reviewAgg] = await Promise.all([
        computeTicketSoldMap(prisma, ws.id),
        prisma.workshopBooking.aggregate({
          where: { workshopId: ws.id, status: "confirmed" },
          _count: { _all: true },
          _sum: { totalAmount: true, netProviderAmount: true, seats: true },
        }),
        prisma.workshopAttendee.count({ where: { workshopId: ws.id } }),
        prisma.workshopAttendee.count({ where: { workshopId: ws.id, checkedIn: true } }),
        prisma.workshopReview.aggregate({
          where: { workshopId: ws.id, isHidden: false },
          _count: { _all: true },
          _avg: { rating: true },
        }),
      ]);
      const base = serializeWorkshopPublic(ws, soldMap, {
        count: reviewAgg._count._all,
        avgRating: reviewAgg._avg.rating ? Number(reviewAgg._avg.rating.toFixed(1)) : null,
      });
      return {
        ...base,
        meetingLink: ws.meetingLink,
        adminNote: ws.adminNote,
        analytics: {
          totalBookings: bookingAgg._count._all,
          confirmedSeats: bookingAgg._sum.seats ?? 0,
          grossRevenue: Number(bookingAgg._sum.totalAmount ?? 0),
          netProviderRevenue: Number(bookingAgg._sum.netProviderAmount ?? 0),
          attendanceRate: attendeeCount > 0 ? Math.round((checkedInCount / attendeeCount) * 100) : 0,
          checkedInCount,
          attendeeCount,
        },
      };
    })
  );

  return NextResponse.json({ data }, { headers: NO_STORE });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in required." } }, { status: 401, headers: NO_STORE });
  }
  const provider = await prisma.workshopProvider.findUnique({ where: { userId: user.id } });
  if (!provider) {
    return NextResponse.json(
      { error: { code: "PROVIDER_REQUIRED", message: "Create your Workshop Provider Profile first." } },
      { status: 400, headers: NO_STORE }
    );
  }

  const parsed = createWorkshopSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: parsed.error.issues[0]?.message || "Invalid workshop details." } },
      { status: 400, headers: NO_STORE }
    );
  }

  const d = parsed.data;
  const slug = slugifyWorkshopTitle(d.title);

  const created = await prisma.workshop.create({
    data: {
      slug,
      providerId: provider.id,
      organizerUserId: user.id,
      status: "draft",
      title: d.title,
      description: d.description,
      learningObjectives: d.learningObjectives,
      whatYouWillLearn: d.whatYouWillLearn,
      topicsCovered: d.topicsCovered,
      rulesAndRegulations: d.rulesAndRegulations,
      category: d.category,
      subject: d.subject,
      formatType: d.formatType,
      skillLevel: d.skillLevel,
      mode: d.mode,
      targetAudience: d.targetAudience,
      deliveryStyle: d.deliveryStyle,
      prerequisiteRequired: d.prerequisiteRequired,
      prerequisiteDetails: d.prerequisiteDetails ?? null,
      coverImage: d.coverImage || null,
      promoMediaUrl: d.promoMediaUrl || null,
      galleryJson: JSON.stringify(d.gallery),
      speakersJson: JSON.stringify(d.speakers),
      minAge: d.minAge ?? null,
      language: d.language,
      instructorIsDelivering: d.instructorIsDelivering,
      hasGuestSpeakers: d.hasGuestSpeakers,
      hasAssignments: d.hasAssignments,
      hasFeedback: d.hasFeedback,
      hasQaSession: d.hasQaSession,
      hasRecordings: d.hasRecordings,
      hasLearningMaterials: d.hasLearningMaterials,
      certificateIncluded: d.certificateIncluded,
      certificateType: d.certificateType,
      certificateRule: d.certificateRule,
      minAttendancePct: d.minAttendancePct,
      authorizedSignature: d.authorizedSignature ?? null,
      venueName: d.venueName ?? null,
      venueAddress: d.venueAddress ?? null,
      meetingLink: d.meetingLink || null,
      timezone: d.timezone,
      durationMinutes: d.durationMinutes,
      startAt: d.startAt ? new Date(d.startAt) : null,
      endAt: d.endAt ? new Date(d.endAt) : null,
      registrationCloseAt: d.registrationCloseAt ? new Date(d.registrationCloseAt) : null,
      currency: d.currency.toUpperCase(),
      freeCommissionPct: DEFAULT_WORKSHOP_COMMISSION.freeCommissionPct,
      paidCommissionPct: DEFAULT_WORKSHOP_COMMISSION.paidCommissionPct,
      processingFeePct: DEFAULT_WORKSHOP_COMMISSION.processingFeePct,
      processingFeeFixed: DEFAULT_WORKSHOP_COMMISSION.processingFeeFixed,
      sessions: {
        create: d.sessions.map((s, idx) => ({
          title: s.title,
          description: s.description ?? null,
          startAt: new Date(s.startAt),
          endAt: new Date(s.endAt),
          meetingLink: s.meetingLink || null,
          venueNote: s.venueNote ?? null,
          sortOrder: idx,
        })),
      },
      ticketTypes: {
        create: d.ticketTypes.map((tt, idx) => ({
          name: tt.name,
          description: tt.description ?? null,
          price: tt.price,
          currency: tt.currency.toUpperCase(),
          capacity: tt.capacity,
          maxPerBooking: tt.maxPerBooking,
          allowTransfer: tt.allowTransfer,
          isGroupTier: tt.isGroupTier,
          saleStartAt: tt.saleStartAt ? new Date(tt.saleStartAt) : null,
          saleEndAt: tt.saleEndAt ? new Date(tt.saleEndAt) : null,
          sortOrder: idx,
        })),
      },
      discountCodes: {
        create: d.discountCodes.map((dc) => ({
          code: dc.code,
          type: dc.type,
          value: dc.value,
          maxUses: dc.maxUses ?? null,
          expiresAt: dc.expiresAt ? new Date(dc.expiresAt) : null,
          isActive: dc.isActive,
        })),
      },
    },
    include: {
      provider: true,
      sessions: { orderBy: { sortOrder: "asc" } },
      ticketTypes: { orderBy: { sortOrder: "asc" } },
    },
  });

  return NextResponse.json(
    { data: serializeWorkshopPublic(created, new Map()) },
    { status: 201, headers: NO_STORE }
  );
}
