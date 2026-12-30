// Config for the public homepage's admin-curated ordered lists (HomeSlot
// rows) — shared between the admin API/UI and the public API so the caps
// and labels never drift apart. Safe to import from client components: no
// server-only imports here.
export type HomeSlotKind = "festival" | "project";

export const HOME_SLOTS = {
  hero: { kind: "festival" as HomeSlotKind, max: 12, label: "Hero Spotlight Cards", description: "Floating festival cards on the homepage hero — 3 random picks shown per visit, rotating through the full list." },
  "showcase-new": { kind: "festival" as HomeSlotKind, max: 6, label: '"Just Opened" Showcase', description: "Festivals shown under the New tab of the homepage showcase carousel." },
  "showcase-upcoming": { kind: "festival" as HomeSlotKind, max: 6, label: '"Coming Soon" Showcase', description: "Festivals shown under the Upcoming tab of the homepage showcase carousel." },
  gallery: { kind: "festival" as HomeSlotKind, max: 10, label: "Festival Logo Gallery", description: "The logo grid near the bottom of the homepage." },
  projects: { kind: "project" as HomeSlotKind, max: 6, label: "Project Spotlight", description: '"Explore standout Creator submissions" grid.' },
} as const;

export type HomeSlotId = keyof typeof HOME_SLOTS;

export const HOME_SLOT_IDS = Object.keys(HOME_SLOTS) as HomeSlotId[];

export function isHomeSlotId(v: string): v is HomeSlotId {
  return Object.prototype.hasOwnProperty.call(HOME_SLOTS, v);
}
