import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import {
  SPONSORSHIP_SLOT_CAPS,
  isSponsorshipEntityType,
  isSponsorshipSlotName,
} from "@/lib/sponsorship-slots";

export async function GET(req: Request) {
  const { error } = await requireChannelPermission("sponsorships", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const entityType = searchParams.get("entityType") ?? "";
  const slot = searchParams.get("slot") ?? "";
  if (!isSponsorshipEntityType(entityType) || !isSponsorshipSlotName(slot)) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid entityType or slot." } }, { status: 400 });
  }

  const rows = await prisma.sponsorshipSlot.findMany({
    where: { entityType, slot },
    orderBy: { sortOrder: "asc" },
    include: {
      project: { select: { id: true, title: true, coverImage: true, creator: { select: { name: true } } } },
      festival: { select: { id: true, name: true, logo: true, coverImage: true, organizer: { select: { name: true } } } },
    },
  });

  const data = rows.map((r) => ({
    id: r.id,
    entityId: r.projectId ?? r.festivalId,
    title: r.project?.title ?? r.festival?.name ?? "",
    image: r.imageOverride || r.project?.coverImage || r.festival?.logo || r.festival?.coverImage || null,
    ownerName: r.project?.creator.name ?? r.festival?.organizer.name ?? "",
    startAt: r.startAt,
    endAt: r.endAt,
    sortOrder: r.sortOrder,
    imageOverride: r.imageOverride,
  }));

  return NextResponse.json({ data, cap: SPONSORSHIP_SLOT_CAPS[slot] });
}

const postSchema = z.object({
  entityType: z.enum(["project", "festival"]),
  slot: z.enum(["grid", "sponsor", "spotlight", "featured", "banner"]),
  entityId: z.string().min(1),
  startAt: z.string().datetime().nullable().optional(),
  endAt: z.string().datetime().nullable().optional(),
  imageOverride: z.string().trim().min(1).optional(),
});

export async function POST(req: Request) {
  const { error } = await requireChannelPermission("sponsorships", "edit");
  if (error) return error;

  const parsed = postSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }
  const b = parsed.data;

  if (b.entityType === "project") {
    const exists = await prisma.project.findUnique({ where: { id: b.entityId }, select: { id: true } });
    if (!exists) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Project not found." } }, { status: 404 });
  } else {
    const exists = await prisma.festival.findUnique({ where: { id: b.entityId }, select: { id: true } });
    if (!exists) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Festival not found." } }, { status: 404 });
  }

  const cap = SPONSORSHIP_SLOT_CAPS[b.slot];
  const existing = await prisma.sponsorshipSlot.findMany({
    where: { entityType: b.entityType, slot: b.slot },
    orderBy: { sortOrder: "asc" },
  });

  // At capacity — evict the oldest entries so the new one always fits,
  // matching "only one/two can be set at a time" for the capped subcategories.
  if (existing.length >= cap) {
    const toEvict = existing.slice(0, existing.length - cap + 1).map((e) => e.id);
    await prisma.sponsorshipSlot.deleteMany({ where: { id: { in: toEvict } } });
  }

  const maxOrder = await prisma.sponsorshipSlot.aggregate({
    where: { entityType: b.entityType, slot: b.slot },
    _max: { sortOrder: true },
  });

  const created = await prisma.sponsorshipSlot.create({
    data: {
      entityType: b.entityType,
      slot: b.slot,
      ...(b.entityType === "project" ? { projectId: b.entityId } : { festivalId: b.entityId }),
      startAt: b.startAt ? new Date(b.startAt) : null,
      endAt: b.endAt ? new Date(b.endAt) : null,
      imageOverride: b.imageOverride || null,
      sortOrder: (maxOrder._max.sortOrder ?? -1) + 1,
    },
  });

  return NextResponse.json({ data: { id: created.id } }, { status: 201 });
}
