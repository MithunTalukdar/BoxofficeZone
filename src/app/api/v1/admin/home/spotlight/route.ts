import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET() {
  const { error } = await requireChannelPermission("home-management", "view");
  if (error) return error;

  const rows = await prisma.homeSpotlight.findMany({
    include: { festival: { select: { id: true, name: true, slug: true, logo: true, coverImage: true } } },
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ data: rows });
}

// videoUrl/photoUrl accept either a real URL or an uploaded base64 data URL
// (the admin UI offers Link/Upload for both) — not `.url()`, which some Zod
// versions reject `data:` URIs under.
const postSchema = z.object({
  festivalId: z.string().min(1),
  mediaType: z.enum(["video", "photo"]),
  videoUrl: z.string().min(1).nullable().optional(),
  photoUrl: z.string().min(1).nullable().optional(),
  descriptionOverride: z.string().nullable().optional(),
  badges: z.array(z.string().min(1).max(40)).max(6).optional(),
  isActive: z.boolean().optional(),
  startAt: z.string().datetime().nullable().optional(),
  endAt: z.string().datetime().nullable().optional(),
});

export async function POST(req: Request) {
  const { error } = await requireChannelPermission("home-management", "edit");
  if (error) return error;

  const parsed = postSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }
  const b = parsed.data;

  if (b.mediaType === "video" && !b.videoUrl) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "A video URL is required when media type is video." } }, { status: 400 });
  }

  const festival = await prisma.festival.findUnique({ where: { id: b.festivalId }, select: { id: true } });
  if (!festival) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Festival not found." } }, { status: 404 });

  const isActive = b.isActive ?? true;

  const row = await prisma.$transaction(async (tx) => {
    if (isActive) {
      await tx.homeSpotlight.updateMany({ where: { isActive: true }, data: { isActive: false } });
    }
    return tx.homeSpotlight.create({
      data: {
        festivalId: b.festivalId,
        mediaType: b.mediaType,
        videoUrl: b.videoUrl || null,
        photoUrl: b.photoUrl || null,
        descriptionOverride: b.descriptionOverride || null,
        badges: b.badges ?? [],
        isActive,
        startAt: b.startAt ? new Date(b.startAt) : null,
        endAt: b.endAt ? new Date(b.endAt) : null,
      },
    });
  });

  return NextResponse.json({ data: row });
}
