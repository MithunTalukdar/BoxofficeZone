import { Prisma } from "@/generated/prisma/client";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { lockHomeSlot } from "@/lib/server/home-capacity";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission, requireSuperAdmin } from "@/lib/admin-auth";
import { HOME_SLOTS, isHomeSlotId } from "@/lib/home-slots";

export async function GET(_req: Request, { params }: { params: Promise<{ slot: string }> }) {
  const { session, error } = await requireChannelPermission("home-management", "view");
  if (error) return error;

  const { slot } = await params;
  if (!isHomeSlotId(slot)) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Unknown homepage slot." } }, { status: 404 });
  }
  const config = HOME_SLOTS[slot];

  const rows = await prisma.homeSlot.findMany({
    where: { slot },
    include:
      config.kind === "festival"
        ? { festival: { select: { id: true, name: true, slug: true, logo: true, coverImage: true, visibility: true, organizer: { select: { id: true, name: true } } } } }
        : { project: { select: { id: true, title: true, slug: true, coverImage: true, visibility: true, creator: { select: { id: true, name: true } } } } },
    orderBy: { sortOrder: "asc" },
  });

  const limit = await prisma.homeSlotCapacity.findUnique({ where: { slot } });
  const user = session!.user;
  const permission = user.adminRoleId && !user.isSuperAdmin ? await prisma.adminRolePermission.findUnique({
    where: { roleId_channel: { roleId: user.adminRoleId, channel: "home-management" } },
  }) : null;
  const full = !!user.isSuperAdmin || !user.adminRoleId;
  return NextResponse.json({ data: rows, max: limit?.capacity ?? config.max,
    canConfigure: !!user.isSuperAdmin, canEdit: full || !!permission?.canEdit, canDelete: full || !!permission?.canDelete });
}

export async function PUT(req: Request, { params }: { params: Promise<{ slot: string }> }) {
  const { session, error } = await requireSuperAdmin();
  if (error) return error;
  const { slot } = await params;
  if (!isHomeSlotId(slot)) return NextResponse.json({ error: { message: "Unknown slot." } }, { status: 404 });
  const parsed = z.object({ capacity: z.number().int().positive().max(2147483647) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: { message: "Enter a positive whole number." } }, { status: 400 });
  const { capacity } = parsed.data;
  const actor = session!.user;
  const request = requestMeta(req.headers);
  return prisma.$transaction(async tx => {
    const before = await lockHomeSlot(tx, slot);
    const count = await tx.homeSlot.count({ where: { slot } });
    if (capacity < count) return NextResponse.json({ error: { message: "Remove selected entries before lowering capacity." } }, { status: 409 });
    if (capacity !== before) {
      await tx.homeSlotCapacity.update({ where: { slot }, data: { capacity } });
      await logActivity(tx, {
        action: "admin.home_capacity", actor: { id: actor.id, role: "admin", name: actor.name, email: actor.email },
        entityType: "HomeSlotCapacity", entityId: slot, summary: "Changed homepage capacity for " + slot,
        metadata: { before, after: capacity }, request,
      });
    }
    return NextResponse.json({ max: capacity });
  });
}

const postSchema = z.object({
  festivalId: z.string().min(1).optional(),
  projectId: z.string().min(1).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ slot: string }> }) {
  const { error } = await requireChannelPermission("home-management", "edit");
  if (error) return error;

  const { slot } = await params;
  if (!isHomeSlotId(slot)) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Unknown homepage slot." } }, { status: 404 });
  }
  const config = HOME_SLOTS[slot];

  const parsed = postSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }
  const { festivalId, projectId } = parsed.data;

  if (config.kind === "festival" && !festivalId) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "festivalId is required for this slot." } }, { status: 400 });
  }
  if (config.kind === "project" && !projectId) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "projectId is required for this slot." } }, { status: 400 });
  }

  if (config.kind === "festival") {
    const festival = await prisma.festival.findUnique({ where: { id: festivalId! }, select: { id: true } });
    if (!festival) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Festival not found." } }, { status: 404 });
  } else {
    const project = await prisma.project.findUnique({ where: { id: projectId! }, select: { id: true } });
    if (!project) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Project not found." } }, { status: 404 });
  }

  try {
    return await prisma.$transaction(async tx => {
      const capacity = await lockHomeSlot(tx, slot);
      const totals = await tx.homeSlot.aggregate({ where: { slot }, _count: true, _max: { sortOrder: true } });
      if (totals._count >= capacity) return NextResponse.json(
        { error: { code: "LIMIT_REACHED", message: "This list is full. Remove an entry before adding another." } }, { status: 409 },
      );
      const row = await tx.homeSlot.create({
        data: {
          slot,
          festivalId: config.kind === "festival" ? festivalId : null,
          projectId: config.kind === "project" ? projectId : null,
          sortOrder: (totals._max.sortOrder ?? -1) + 1,
        },
      });
      return NextResponse.json({ data: row });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
      return NextResponse.json({ error: { code: "CONFLICT", message: "That's already in this list." } }, { status: 409 });
    throw error;
  }
}
