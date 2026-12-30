import { prisma } from "@/lib/auth";
import { getSiteUrl } from "@/lib/site-url";

// The festival's cover image and logo, as URLs an email client can actually load.
// Festival images are often stored inline as base64 `data:` URLs, which Gmail and
// most clients refuse to render, so those are served through a public, unguessable
// (festival id) route instead — see /api/v1/festival-images/[id]/[kind].
export type FestivalEmailBranding = { coverUrl: string | null; logoUrl: string | null };

const EMPTY: FestivalEmailBranding = { coverUrl: null, logoUrl: null };
const TTL_MS = 60_000;
const cache = new Map<string, { at: number; value: FestivalEmailBranding }>();

function emailImageUrl(festivalId: string, kind: "cover" | "logo", value: string | null, version: number): string | null {
  const v = value?.trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v;
  if (v.startsWith("/")) return `${getSiteUrl()}${v}`;
  if (v.startsWith("data:image/")) return `${getSiteUrl()}/api/v1/festival-images/${festivalId}/${kind}?v=${version}`;
  return null;
}

export async function getFestivalEmailBranding(festivalId: string | null | undefined): Promise<FestivalEmailBranding> {
  if (!festivalId) return EMPTY;
  const hit = cache.get(festivalId);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;

  const f = await prisma.festival
    .findUnique({ where: { id: festivalId }, select: { logo: true, coverImage: true, updatedAt: true } })
    .catch(() => null);
  const version = f?.updatedAt?.getTime() ?? 0;
  const value = f
    ? { coverUrl: emailImageUrl(festivalId, "cover", f.coverImage, version), logoUrl: emailImageUrl(festivalId, "logo", f.logo, version) }
    : EMPTY;
  cache.set(festivalId, { at: Date.now(), value });
  return value;
}
