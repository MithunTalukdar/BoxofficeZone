import { prisma } from "@/lib/auth";
import { getSiteUrl } from "@/lib/site-url";

/**
 * The Pro/Premium badge as an inline-HTML snippet for use inside an email
 * template (a different rendering context than the site — no SVG/CSS
 * classes, explicit width/height on <img> since email clients need them).
 * Reads the tier's config directly via Prisma (server-side, no HTTP
 * round-trip). Returns "" for "free"/unknown tiers — callers just splice
 * this into their template string, no conditional needed at the call site.
 */
export async function membershipBadgeHtml(tier: "pro" | "premium" | string): Promise<string> {
  if (tier !== "pro" && tier !== "premium") return "";

  const row = await prisma.membershipTierBadge.findUnique({ where: { tier } });
  if (!row) return "";

  if (row.badgeImageUrl) {
    const src = row.badgeImageUrl.startsWith("http") ? row.badgeImageUrl : `${getSiteUrl()}${row.badgeImageUrl}`;
    return `<img src="${src}" alt="${row.label}" width="60" height="20" style="display: inline-block; vertical-align: middle; height: 20px; width: auto; max-width: 90px;" />`;
  }

  return `<span style="display: inline-block; vertical-align: middle; background-color: ${row.accentColor}; color: #ffffff; font-size: 10px; font-weight: 800; letter-spacing: 0.05em; padding: 2px 8px; border-radius: 999px;">${row.label.toUpperCase()}</span>`;
}
