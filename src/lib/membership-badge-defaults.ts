// Shared source of truth for the Pro/Premium badge's default branding —
// today's original hardcoded MembershipBadge.tsx values. Used by both
// prisma/seed-membership-badges.ts (initial seed) and the admin panel's
// "Reset to Default" action, so the two never drift apart.
export const MEMBERSHIP_BADGE_DEFAULTS: Record<"pro" | "premium", { label: string; iconKey: string; accentColor: string }> = {
  pro: { label: "Pro", iconKey: "bolt", accentColor: "#2563eb" }, // matches text-blue-600
  premium: { label: "Premium", iconKey: "laurel", accentColor: "#9333ea" }, // matches text-purple-600
};
