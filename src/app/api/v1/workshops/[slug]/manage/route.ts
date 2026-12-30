import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { canTransitionWorkshopStatus, safeJsonParse } from "@/lib/workshops/constants";
import { computeTicketSoldMap, getSessionUser, serializeWorkshopPublic } from "@/lib/workshops/server";
import { updateWorkshopSchema } from "@/lib/workshops/validation";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

async function loadOwnedWorkshop(slug: string, user: { id: string; isAdmin?: boolean }) {
  const ws = await prisma.workshop.findUnique({
    where: { slug },
    include: {
      provider: true,
      sessions: { orderBy: { sortOrder: "asc" } },
      ticketTypes: { orderBy: { sortOrder: "asc" } },
      discountCodes: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!ws) return { error: NextResponse.json({ error: { code: "NOT_FOUND", message: "Workshop not found." } }, { status: 404, headers: NO_STORE }) };
  if (ws.organizerUserId !== user.id && !user.isAdmin) {
    return { error: NextResponse.json({ error: { code: "FORBIDDEN", message: "Access denied." } }, { status: 403, headers: NO_STORE }) };
  }
  return { ws };
}

export async function GET(_req: Request, context: { params: Promise<{ slug: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in required." } }, { status: 401, headers: NO_STORE });
  const { slug } = await context.params;
  const loaded = await loadOwnedWorkshop(slug, user);
  if ("error" in loaded) return loaded.error;
  const { ws } = loaded;
  const [soldMap, waitlistCount, bookingsCount, certCount] = await Promise.all([
    computeTicketSoldMap(prisma, ws.id),
    prisma.workshopWaitlist.count({ where: { workshopId: ws.id } }),
    prisma.workshopBooking.count({ where: { workshopId: ws.id } }),
    prisma.workshopCertificate.count({ where: { workshopId: ws.id } }),
  ]);

  return NextResponse.json(
    {
      data: {
        ...serializeWorkshopPublic(ws, soldMap),
        meetingLink: ws.meetingLink,
        adminNote: ws.adminNote,
        freeCommissionPct: Number(ws.freeCommissionPct),
        paidCommissionPct: Number(ws.paidCommissionPct),
        processingFeePct: Number(ws.processingFeePct),
        processingFeeFixed: Number(ws.processingFeeFixed),
        authorizedSignature: ws.authorizedSignature,
        discountCodes: ws.discountCodes.map((dc) => ({
          ...dc,
          value: Number(dc.value),
          expiresAt: dc.expiresAt?.toISOString() ?? null,
          createdAt: dc.createdAt.toISOString(),
        })),
        credentials: safeJsonParse(ws.provider.credentialsJson, []),
        waitlistCount,
        bookingsCount,
        certificatesCount: certCount,
      },
    },
    { headers: NO_STORE }
  );
}

export async function PATCH(req: Request, context: { params: Promise<{ slug: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in required." } }, { status: 401, headers: NO_STORE });
  const { slug } = await context.params;
  const loaded = await loadOwnedWorkshop(slug, user);
  if ("error" in loaded) return loaded.error;
  const { ws } = loaded;

  const parsed = updateWorkshopSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: parsed.error.issues[0]?.message || "Invalid update payload." } },
      { status: 400, headers: NO_STORE }
    );
  }
  const d = parsed.data;

  if (d.nextStatus && d.nextStatus !== ws.status) {
    const actor = user.isAdmin ? "admin" : "provider";
    if (!canTransitionWorkshopStatus(ws.status, d.nextStatus, actor)) {
      return NextResponse.json(
        { error: { code: "INVALID_TRANSITION", message: `Cannot transition workshop from ${ws.status} to ${d.nextStatus}.` } },
        { status: 409, headers: NO_STORE }
      );
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (d.sessions) {
      await tx.workshopSession.deleteMany({ where: { workshopId: ws.id } });
      if (d.sessions.length > 0) {
        await tx.workshopSession.createMany({
          data: d.sessions.map((s, idx) => ({
            workshopId: ws.id,
            title: s.title,
            description: s.description ?? null,
            startAt: new Date(s.startAt),
            endAt: new Date(s.endAt),
            meetingLink: s.meetingLink || null,
            venueNote: s.venueNote ?? null,
            sortOrder: idx,
          })),
        });
      }
    }
    if (d.ticketTypes) {
      const bookingCount = await tx.workshopBooking.count({ where: { workshopId: ws.id } });
      if (bookingCount === 0) {
        await tx.workshopTicketType.deleteMany({ where: { workshopId: ws.id } });
        if (d.ticketTypes.length > 0) {
          await tx.workshopTicketType.createMany({
            data: d.ticketTypes.map((tt, idx) => ({
              workshopId: ws.id,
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
          });
        }
      } else {
        // Preserve referenced ticket types once bookings exist; only append new tiers.
        for (let idx = 0; idx < d.ticketTypes.length; idx++) {
          const tt = d.ticketTypes[idx];
          const existing = await tx.workshopTicketType.findFirst({ where: { workshopId: ws.id, name: tt.name } });
          if (existing) {
            await tx.workshopTicketType.update({
              where: { id: existing.id },
              data: {
                description: tt.description ?? null,
                capacity: tt.capacity,
                maxPerBooking: tt.maxPerBooking,
                allowTransfer: tt.allowTransfer,
                isGroupTier: tt.isGroupTier,
                saleStartAt: tt.saleStartAt ? new Date(tt.saleStartAt) : null,
                saleEndAt: tt.saleEndAt ? new Date(tt.saleEndAt) : null,
              },
            });
          } else {
            await tx.workshopTicketType.create({
              data: {
                workshopId: ws.id,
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
              },
            });
          }
        }
      }
    }
    if (d.discountCodes) {
      for (const dc of d.discountCodes) {
        await tx.workshopDiscountCode.upsert({
          where: { workshopId_code: { workshopId: ws.id, code: dc.code } },
          create: {
            workshopId: ws.id,
            code: dc.code,
            type: dc.type,
            value: dc.value,
            maxUses: dc.maxUses ?? null,
            expiresAt: dc.expiresAt ? new Date(dc.expiresAt) : null,
            isActive: dc.isActive,
          },
          update: {
            type: dc.type,
            value: dc.value,
            maxUses: dc.maxUses ?? null,
            expiresAt: dc.expiresAt ? new Date(dc.expiresAt) : null,
            isActive: dc.isActive,
          },
        });
      }
    }

    return tx.workshop.update({
      where: { id: ws.id },
      data: {
        ...(d.title !== undefined ? { title: d.title } : {}),
        ...(d.description !== undefined ? { description: d.description } : {}),
        ...(d.learningObjectives !== undefined ? { learningObjectives: d.learningObjectives } : {}),
        ...(d.whatYouWillLearn !== undefined ? { whatYouWillLearn: d.whatYouWillLearn } : {}),
        ...(d.topicsCovered !== undefined ? { topicsCovered: d.topicsCovered } : {}),
        ...(d.rulesAndRegulations !== undefined ? { rulesAndRegulations: d.rulesAndRegulations } : {}),
        ...(d.category !== undefined ? { category: d.category } : {}),
        ...(d.subject !== undefined ? { subject: d.subject } : {}),
        ...(d.formatType !== undefined ? { formatType: d.formatType } : {}),
        ...(d.skillLevel !== undefined ? { skillLevel: d.skillLevel } : {}),
        ...(d.mode !== undefined ? { mode: d.mode } : {}),
        ...(d.targetAudience !== undefined ? { targetAudience: d.targetAudience } : {}),
        ...(d.deliveryStyle !== undefined ? { deliveryStyle: d.deliveryStyle } : {}),
        ...(d.prerequisiteRequired !== undefined ? { prerequisiteRequired: d.prerequisiteRequired } : {}),
        ...(d.prerequisiteDetails !== undefined ? { prerequisiteDetails: d.prerequisiteDetails } : {}),
        ...(d.coverImage !== undefined ? { coverImage: d.coverImage || null } : {}),
        ...(d.promoMediaUrl !== undefined ? { promoMediaUrl: d.promoMediaUrl || null } : {}),
        ...(d.gallery !== undefined ? { galleryJson: JSON.stringify(d.gallery) } : {}),
        ...(d.speakers !== undefined ? { speakersJson: JSON.stringify(d.speakers) } : {}),
        ...(d.minAge !== undefined ? { minAge: d.minAge } : {}),
        ...(d.language !== undefined ? { language: d.language } : {}),
        ...(d.instructorIsDelivering !== undefined ? { instructorIsDelivering: d.instructorIsDelivering } : {}),
        ...(d.hasGuestSpeakers !== undefined ? { hasGuestSpeakers: d.hasGuestSpeakers } : {}),
        ...(d.hasAssignments !== undefined ? { hasAssignments: d.hasAssignments } : {}),
        ...(d.hasFeedback !== undefined ? { hasFeedback: d.hasFeedback } : {}),
        ...(d.hasQaSession !== undefined ? { hasQaSession: d.hasQaSession } : {}),
        ...(d.hasRecordings !== undefined ? { hasRecordings: d.hasRecordings } : {}),
        ...(d.hasLearningMaterials !== undefined ? { hasLearningMaterials: d.hasLearningMaterials } : {}),
        ...(d.certificateIncluded !== undefined ? { certificateIncluded: d.certificateIncluded } : {}),
        ...(d.certificateType !== undefined ? { certificateType: d.certificateType } : {}),
        ...(d.certificateRule !== undefined ? { certificateRule: d.certificateRule } : {}),
        ...(d.minAttendancePct !== undefined ? { minAttendancePct: d.minAttendancePct } : {}),
        ...(d.authorizedSignature !== undefined ? { authorizedSignature: d.authorizedSignature } : {}),
        ...(d.venueName !== undefined ? { venueName: d.venueName } : {}),
        ...(d.venueAddress !== undefined ? { venueAddress: d.venueAddress } : {}),
        ...(d.meetingLink !== undefined ? { meetingLink: d.meetingLink || null } : {}),
        ...(d.timezone !== undefined ? { timezone: d.timezone } : {}),
        ...(d.durationMinutes !== undefined ? { durationMinutes: d.durationMinutes } : {}),
        ...(d.startAt !== undefined ? { startAt: d.startAt ? new Date(d.startAt) : null } : {}),
        ...(d.endAt !== undefined ? { endAt: d.endAt ? new Date(d.endAt) : null } : {}),
        ...(d.registrationCloseAt !== undefined ? { registrationCloseAt: d.registrationCloseAt ? new Date(d.registrationCloseAt) : null } : {}),
        ...(d.currency !== undefined ? { currency: d.currency.toUpperCase() } : {}),
        ...(d.nextStatus !== undefined
          ? {
              status: d.nextStatus,
              ...(d.nextStatus === "published" && !ws.publishedAt ? { publishedAt: new Date() } : {}),
            }
          : {}),
      },
      include: {
        provider: true,
        sessions: { orderBy: { sortOrder: "asc" } },
        ticketTypes: { orderBy: { sortOrder: "asc" } },
      },
    });
  });

  const soldMap = await computeTicketSoldMap(prisma, updated.id);
  return NextResponse.json({ data: serializeWorkshopPublic(updated, soldMap) }, { headers: NO_STORE });
}

export async function DELETE(_req: Request, context: { params: Promise<{ slug: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "Sign in required." } }, { status: 401, headers: NO_STORE });
  const { slug } = await context.params;
  const loaded = await loadOwnedWorkshop(slug, user);
  if ("error" in loaded) return loaded.error;
  const { ws } = loaded;
  const bookings = await prisma.workshopBooking.count({ where: { workshopId: ws.id } });
  if (bookings > 0 && !user.isAdmin) {
    return NextResponse.json(
      { error: { code: "HAS_BOOKINGS", message: "Workshops with bookings cannot be deleted. Cancel or postpone instead." } },
      { status: 409, headers: NO_STORE }
    );
  }
  await prisma.workshop.delete({ where: { id: ws.id } });
  return NextResponse.json({ data: { deleted: true } }, { headers: NO_STORE });
}
