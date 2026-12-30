import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const MAX_FEATURED = 6;

export async function GET() {
  const { error } = await requireChannelPermission("featured-content", "view");
  if (error) return error;

  const featured = await prisma.featuredFestival.findMany({
    include: {
      festival: {
        select: {
          id: true,
          name: true,
          slug: true,
          logo: true,
          visibility: true,
          organizer: { select: { id: true, name: true } },
        },
      },
    },
    orderBy: { sortOrder: "asc" },
  });

  return NextResponse.json({ data: featured });
}

const postSchema = z.object({
  festivalId: z.string().min(1),
  startAt: z.string().datetime().nullable().optional(),
  endAt: z.string().datetime().nullable().optional(),
});

export async function POST(req: Request) {
  const { error } = await requireChannelPermission("featured-content", "edit");
  if (error) return error;

  const parsed = postSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }
  const { festivalId, startAt, endAt } = parsed.data;

  const festival = await prisma.festival.findUnique({ where: { id: festivalId }, select: { id: true } });
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Festival not found." } }, { status: 404 });
  }

  const existing = await prisma.featuredFestival.findUnique({ where: { festivalId } });
  if (!existing) {
    const count = await prisma.featuredFestival.count();
    if (count >= MAX_FEATURED) {
      return NextResponse.json({ error: { code: "LIMIT_REACHED", message: `You can feature at most ${MAX_FEATURED} festivals. Remove one before adding another.` } }, { status: 409 });
    }
  }

  const featured = await prisma.featuredFestival.upsert({
    where: { festivalId },
    create: {
      festivalId,
      startAt: startAt ? new Date(startAt) : null,
      endAt: endAt ? new Date(endAt) : null,
      sortOrder: await prisma.featuredFestival.count(),
    },
    update: {
      startAt: startAt ? new Date(startAt) : null,
      endAt: endAt ? new Date(endAt) : null,
    },
  });

  return NextResponse.json({ data: featured });
}
