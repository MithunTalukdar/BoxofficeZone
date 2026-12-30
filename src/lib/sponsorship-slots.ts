export type SponsorshipEntityType = "project" | "festival";
export type SponsorshipSlotName = "grid" | "sponsor" | "spotlight" | "featured" | "banner";

export const SPONSORSHIP_SLOT_NAMES: SponsorshipSlotName[] = ["grid", "sponsor", "spotlight", "featured", "banner"];

// How many entries each subcategory allows at once — exceeding the cap
// evicts the oldest entry so admins never have to manually clear a slot
// before assigning a new one. "sponsor" just marks a SPONSORED ribbon badge
// on a card (not an exclusive UI placement like spotlight/banner), so it has
// no real limit — UNLIMITED_SLOT_CAP stands in for "no cap" without passing
// Infinity into Prisma's `take`.
export const UNLIMITED_SLOT_CAP = 100_000;

export const SPONSORSHIP_SLOT_CAPS: Record<SponsorshipSlotName, number> = {
  grid: 12,
  sponsor: UNLIMITED_SLOT_CAP,
  spotlight: 1,
  featured: 2,
  banner: 1,
};

export function isSponsorshipEntityType(v: string): v is SponsorshipEntityType {
  return v === "project" || v === "festival";
}

export function isSponsorshipSlotName(v: string): v is SponsorshipSlotName {
  return (SPONSORSHIP_SLOT_NAMES as string[]).includes(v);
}
