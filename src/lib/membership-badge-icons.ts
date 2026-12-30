// Curated icon set for the Pro/Premium badge (see MembershipBadge.tsx and
// AdminMembershipBadgesPanel.tsx) — a fixed list rather than arbitrary icon
// upload, keeping the vector-pill render path simple and safe. Each path is
// drawn on a 24×24 grid, filled with `currentColor`. An admin wanting a
// fully custom look isn't limited to this set — they can upload a whole
// custom badge image instead, which replaces the icon+label+color pill
// entirely.
export const MEMBERSHIP_BADGE_ICONS: Record<string, { label: string; path: string }> = {
  // The two paths this app has always used — kept as the seeded defaults
  // for "pro" and "premium" so nothing changes visually until an admin
  // actually picks something else.
  bolt: { label: "Bolt", path: "M12 2l-7 12h5l-2 8 8-10h-5l1-10z" },
  laurel: { label: "Laurel", path: "M3 20h18l-1-9-4 3-4-7-4 7-4-3L3 20zM2 21h20v-2H2z" },
  star: {
    label: "Star",
    path: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
  },
  crown: {
    label: "Crown",
    path: "M4 18h16l1.5-9-5.5 3-4-6-4 6-5.5-3L4 18zm0 2h16v1.5H4V20z",
  },
  shield: {
    label: "Shield",
    path: "M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5l8-3zm-1.2 13.4l5.6-5.6-1.4-1.4-4.2 4.2-1.8-1.8-1.4 1.4 3.2 3.2z",
  },
  sparkles: {
    label: "Sparkles",
    path: "M10 2l1.6 4.4L16 8l-4.4 1.6L10 14l-1.6-4.4L4 8l4.4-1.6L10 2zm8 8l1 2.8L22 14l-2.8 1L18 18l-1-2.8L14 14l2.8-1L18 10zM6 15l.9 2.4L9 18l-2.1.6L6 21l-.9-2.4L3 18l2.1-.6L6 15z",
  },
  gem: {
    label: "Gem",
    path: "M6 3h12l3 5-9 13L3 8l3-5zm.6 5.4L12 18.6l5.4-10.2H6.6zM7 5l-1.6 2.8h13.2L17 5H7z",
  },
};

export type MembershipBadgeIconKey = keyof typeof MEMBERSHIP_BADGE_ICONS;

export function getBadgeIconPath(key: string): string {
  return MEMBERSHIP_BADGE_ICONS[key]?.path ?? MEMBERSHIP_BADGE_ICONS.bolt.path;
}
