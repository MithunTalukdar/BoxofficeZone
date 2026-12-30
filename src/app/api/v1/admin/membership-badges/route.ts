import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { saveDataUrlImage, deleteLocalMedia, isLocalMediaUrl, LocalMediaError } from "@/lib/local-media";
import { MEMBERSHIP_BADGE_DEFAULTS } from "@/lib/membership-badge-defaults";

const UPLOAD_DIR = "membership-badges";

export async function GET() {
  const { error } = await requireChannelPermission("membership-badges", "view");
  if (error) return error;

  const rows = await prisma.membershipTierBadge.findMany({ orderBy: { tier: "asc" } });
  return NextResponse.json({ data: rows });
}

const tierEnum = z.enum(["pro", "premium"]);

const bodySchema = z.object({
  tier: tierEnum,
  reset: z.boolean().optional(),
  label: z.string().trim().min(1).max(40).optional(),
  iconKey: z.string().trim().min(1).max(40).optional(),
  accentColor: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Must be a hex color like #2563eb").optional(),
  // A new upload (data: URL, saved to a real file), an external link
  // (stored as-is), or null (clears back to the icon+label+color pill).
  badgeImageUrl: z.string().trim().nullable().optional(),
});

export async function PATCH(req: Request) {
  const { error } = await requireChannelPermission("membership-badges", "edit");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  const existing = await prisma.membershipTierBadge.findUnique({ where: { tier: b.tier } });
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Tier badge not found — run the seed script first." } }, { status: 404 });
  }

  if (b.reset) {
    if (isLocalMediaUrl(existing.badgeImageUrl, UPLOAD_DIR)) await deleteLocalMedia(existing.badgeImageUrl!, UPLOAD_DIR);
    const d = MEMBERSHIP_BADGE_DEFAULTS[b.tier];
    await prisma.membershipTierBadge.update({
      where: { tier: b.tier },
      data: { label: d.label, iconKey: d.iconKey, accentColor: d.accentColor, badgeImageUrl: null },
    });
    return NextResponse.json({ data: { ok: true } });
  }

  let badgeImageUrl: string | null | undefined = b.badgeImageUrl;
  if (b.badgeImageUrl !== undefined) {
    if (b.badgeImageUrl && b.badgeImageUrl.startsWith("data:")) {
      try {
        const saved = await saveDataUrlImage({ dataUrl: b.badgeImageUrl, dir: UPLOAD_DIR });
        badgeImageUrl = saved.link;
      } catch (err) {
        const message = err instanceof LocalMediaError ? err.message : "Failed to save the uploaded image.";
        return NextResponse.json({ error: { code: "BAD_REQUEST", message } }, { status: 400 });
      }
    }
    // A previous local upload is being replaced or cleared — clean it up.
    if (isLocalMediaUrl(existing.badgeImageUrl, UPLOAD_DIR) && existing.badgeImageUrl !== badgeImageUrl) {
      await deleteLocalMedia(existing.badgeImageUrl!, UPLOAD_DIR);
    }
  }

  await prisma.membershipTierBadge.update({
    where: { tier: b.tier },
    data: {
      ...(b.label !== undefined ? { label: b.label } : {}),
      ...(b.iconKey !== undefined ? { iconKey: b.iconKey } : {}),
      ...(b.accentColor !== undefined ? { accentColor: b.accentColor } : {}),
      ...(badgeImageUrl !== undefined ? { badgeImageUrl } : {}),
    },
  });

  return NextResponse.json({ data: { ok: true } });
}
