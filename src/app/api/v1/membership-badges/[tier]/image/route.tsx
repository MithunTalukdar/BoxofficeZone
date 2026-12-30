import { ImageResponse } from "next/og";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { MEMBERSHIP_BADGE_DEFAULTS } from "@/lib/membership-badge-defaults";
import { getBadgeIconPath } from "@/lib/membership-badge-icons";

// A real, downloadable PNG of the *current* admin-configured Pro/Premium
// badge — used by the Brand Kit's "Pro Badge" / "Premium Badge" assets so
// creators/organizers can't end up distributing stale artwork that no
// longer matches what the site actually renders. No auth required: this is
// the same public branding the badge shows everywhere on the site already.
export const dynamic = "force-dynamic";

async function loadConfig(tier: "pro" | "premium") {
  const row = await prisma.membershipTierBadge.findUnique({ where: { tier } });
  return row ?? { ...MEMBERSHIP_BADGE_DEFAULTS[tier], badgeImageUrl: null as string | null };
}

export async function GET(request: Request, { params }: { params: Promise<{ tier: string }> }) {
  const { tier: raw } = await params;
  const tier = raw.toLowerCase();
  if (tier !== "pro" && tier !== "premium") {
    return new NextResponse(null, { status: 404 });
  }

  const cfg = await loadConfig(tier);

  // Admin uploaded a full custom badge image — proxy the actual bytes
  // (rather than redirecting) so the asset stays same-origin/CORS-safe for
  // the Brand Kit's client-side format conversion, whether the source is a
  // local upload or an external link.
  if (cfg.badgeImageUrl) {
    const source = cfg.badgeImageUrl.startsWith("/") ? new URL(cfg.badgeImageUrl, request.url).toString() : cfg.badgeImageUrl;
    try {
      const upstream = await fetch(source);
      if (upstream.ok) {
        const buffer = await upstream.arrayBuffer();
        return new NextResponse(buffer, {
          status: 200,
          headers: {
            "Content-Type": upstream.headers.get("content-type") ?? "image/png",
            "Cache-Control": "public, max-age=0, must-revalidate",
          },
        });
      }
    } catch {
      // Fall through to the generated pill below.
    }
  }

  const iconPath = getBadgeIconPath(cfg.iconKey);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "22px 40px",
            borderRadius: 999,
            border: `5px solid ${cfg.accentColor}`,
            backgroundColor: `${cfg.accentColor}1a`,
          }}
        >
          <svg width={52} height={52} viewBox="0 0 24 24">
            <path d={iconPath} fill={cfg.accentColor} />
          </svg>
          <span style={{ fontSize: 60, fontWeight: 900, letterSpacing: 4, color: cfg.accentColor }}>
            {cfg.label.toUpperCase()}
          </span>
        </div>
      </div>
    ),
    { width: 640, height: 220 }
  );
}
