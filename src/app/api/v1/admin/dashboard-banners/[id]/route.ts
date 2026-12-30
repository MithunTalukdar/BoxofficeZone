import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { isValidCtaUrl } from "@/lib/cta-url";

const patchSchema = z.object({
  badgeText: z.string().trim().min(1).optional(),
  title: z.string().trim().min(1).optional(),
  subtitle: z.string().nullable().optional(),
  metaText: z.string().nullable().optional(),
  metaHighlight: z.string().nullable().optional(),
  // Empty = hide the button on the banner.
  ctaText: z.string().trim().optional(),
  // Empty/null = link to the banner's project/festival page.
  ctaUrl: z.string().trim().refine(isValidCtaUrl, "Must be a site path like /tickets or a full http(s) URL.").nullable().optional(),
  imageOverride: z.string().nullable().optional(),
  startAt: z.string().datetime().nullable().optional(),
  endAt: z.string().datetime().nullable().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("featured-content", "edit");
  if (error) return error;

  const { id } = await params;
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }
  const b = parsed.data;

  const updated = await prisma.dashboardBanner.update({
    where: { id },
    data: {
      ...(b.badgeText !== undefined ? { badgeText: b.badgeText } : {}),
      ...(b.title !== undefined ? { title: b.title } : {}),
      ...(b.subtitle !== undefined ? { subtitle: b.subtitle || null } : {}),
      ...(b.metaText !== undefined ? { metaText: b.metaText || null } : {}),
      ...(b.metaHighlight !== undefined ? { metaHighlight: b.metaHighlight || null } : {}),
      ...(b.ctaText !== undefined ? { ctaText: b.ctaText } : {}),
      ...(b.ctaUrl !== undefined ? { ctaUrl: b.ctaUrl || null } : {}),
      ...(b.imageOverride !== undefined ? { imageOverride: b.imageOverride || null } : {}),
      ...(b.startAt !== undefined ? { startAt: b.startAt ? new Date(b.startAt) : null } : {}),
      ...(b.endAt !== undefined ? { endAt: b.endAt ? new Date(b.endAt) : null } : {}),
    },
  });

  return NextResponse.json({ data: { id: updated.id } });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("featured-content", "delete");
  if (error) return error;

  const { id } = await params;
  await prisma.dashboardBanner.delete({ where: { id } });

  return NextResponse.json({ data: { ok: true } });
}
