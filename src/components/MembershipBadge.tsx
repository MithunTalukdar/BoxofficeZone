"use client";

import { useMembershipBadgeConfig } from "@/lib/useMembershipBadgeConfig";
import { getBadgeIconPath } from "@/lib/membership-badge-icons";

type Membership = "Free" | "Pro" | "Premium";
type Size = "xs" | "sm" | "md" | "lg" | "xl";

type SizeCfg = {
  h: number;    // pill/box height px
  icon: number; // icon size px
  px: number;   // side padding px (pill mode)
  fs: number;   // font-size px (pill mode)
  imgW: number; // fixed box width px for image mode (object-fit: contain)
};

// Adjust any row to resize all badges of that size sitewide. Heights match
// the original hardcoded values exactly, so the seeded/fallback defaults
// render pixel-identical to the badge this replaced.
const SIZES: Record<Size, SizeCfg> = {
  xs: { h: 16, icon: 8, px: 5, fs: 7, imgW: 36 },
  sm: { h: 18, icon: 10, px: 6, fs: 9, imgW: 42 },
  md: { h: 20, icon: 10, px: 6, fs: 9, imgW: 46 },
  lg: { h: 22, icon: 12, px: 7, fs: 10, imgW: 52 },
  xl: { h: 26, icon: 14, px: 8, fs: 11, imgW: 62 },
};

function normalizeTier(membership: string): "pro" | "premium" | null {
  const m = membership.trim().toLowerCase();
  if (m === "pro") return "pro";
  if (m === "premium") return "premium";
  return null;
}

export function MembershipBadge({
  membership,
  size = "sm",
  className = "",
  showStandard = false,
}: {
  membership: Membership | string;
  size?: Size;
  className?: string;
  showStandard?: boolean;
}) {
  const config = useMembershipBadgeConfig();
  const tier = normalizeTier(membership);
  const s = SIZES[size];

  // Optional crisp metallic Standard pill so users immediately tell Standard
  // apart from Pro and Premium across festival, ticket, and spotlight cards.
  if (!tier) {
    if (!showStandard) return null;
    return (
      <span
        className={`tier-badge-standard inline-flex items-center gap-1 rounded-full shrink-0 max-w-[160px] ${className}`}
        style={{
          height: s.h,
          paddingLeft: s.px,
          paddingRight: s.px,
        }}
        title="Standard"
      >
        <span
          aria-hidden="true"
          className="inline-block rounded-full bg-slate-400 dark:bg-slate-300 shrink-0"
          style={{ width: Math.max(5, s.icon - 4), height: Math.max(5, s.icon - 4) }}
        />
        <span
          className="truncate font-bold"
          style={{ fontSize: s.fs, letterSpacing: "0.08em", fontFamily: "system-ui,-apple-system,sans-serif" }}
        >
          STANDARD
        </span>
      </span>
    );
  }

  const cfg = config[tier];

  // Admin uploaded a full custom badge image — it completely replaces the
  // icon+label+color pill. Rendered inside a fixed-size box with
  // object-fit: contain, so an odd aspect ratio gets letterboxed rather
  // than stretching or overflowing the layout at every call site.
  if (cfg.badgeImageUrl) {
    return (
      <span
        className={`inline-flex items-center justify-center shrink-0 ${className}`}
        style={{ width: s.imgW, height: s.h }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cfg.badgeImageUrl}
          alt={cfg.label}
          className="max-w-full max-h-full object-contain"
        />
      </span>
    );
  }

  const tierClass = tier === "premium" ? "tier-badge-premium" : "tier-badge-pro";

  // Luminous holographic tier pill — preserves admin-edited label, iconKey,
  // and accentColor while adding unmistakable Pro vs Premium visual identity.
  return (
    <span
      className={`${tierClass} inline-flex items-center gap-1 rounded-full shrink-0 max-w-[160px] relative overflow-hidden ${className}`}
      style={{
        height: s.h,
        paddingLeft: s.px + 1,
        paddingRight: s.px + 1,
        ["--badge-accent" as string]: cfg.accentColor,
      }}
      title={cfg.label}
    >
      <svg width={s.icon} height={s.icon} viewBox="0 0 24 24" className="shrink-0 relative z-10">
        <path d={getBadgeIconPath(cfg.iconKey)} fill="currentColor" />
      </svg>
      <span
        className="truncate font-extrabold relative z-10"
        style={{ fontSize: s.fs, letterSpacing: "0.08em", fontFamily: "system-ui,-apple-system,sans-serif" }}
      >
        {cfg.label.toUpperCase()}
      </span>
    </span>
  );
}
