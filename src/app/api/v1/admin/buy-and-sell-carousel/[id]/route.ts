import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { deleteLocalMedia, isLocalMediaUrl } from "@/lib/local-media";

const CAROUSEL_DIR = "buy-and-sell-carousel";

const patchSchema = z.object({ order: z.coerce.number().int() });

// Used for reordering (swap two rows' `order`) — mirrors PATCH
// /api/v1/admin/brand-logos/[id].
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("home-management", "edit");
  if (error) return error;
  const { id } = await params;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }

  const existing = await prisma.buyAndSellCarouselImage.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Carousel image not found." } }, { status: 404 });
  }

  await prisma.buyAndSellCarouselImage.update({ where: { id }, data: { order: parsed.data.order } });
  return NextResponse.json({ data: { ok: true } });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("home-management", "delete");
  if (error) return error;
  const { id } = await params;

  const existing = await prisma.buyAndSellCarouselImage.findUnique({ where: { id } });
  await prisma.buyAndSellCarouselImage.delete({ where: { id } }).catch(() => null);
  if (existing && isLocalMediaUrl(existing.image, CAROUSEL_DIR)) await deleteLocalMedia(existing.image, CAROUSEL_DIR);

  return NextResponse.json({ data: { ok: true } });
}
