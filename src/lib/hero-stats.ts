// Homepage hero "mini stats" strip. Isomorphic (no server imports) so the
// public Hero component, the API routes and the admin editor share one shape.

export type HeroStatKey = "events" | "creators" | "awards";

export type HeroStatItem = {
  key: HeroStatKey;
  /** The big figure, e.g. "12,000+". */
  value: string;
  /** Custom label. Blank = use the translated default for the key. */
  label: string;
  visible: boolean;
};

export type HeroStatsConfig = {
  /** Master switch for the whole strip. */
  visible: boolean;
  items: HeroStatItem[];
};

export const HERO_STAT_KEYS: HeroStatKey[] = ["events", "creators", "awards"];

/** Translation key used when an item's custom label is blank. */
export const HERO_STAT_DEFAULT_LABEL_KEY: Record<HeroStatKey, string> = {
  events: "home.hero.globalEvents",
  creators: "home.hero.activeCreators",
  awards: "home.hero.awardBodies",
};

export const DEFAULT_HERO_STATS: HeroStatsConfig = {
  visible: true,
  items: [
    { key: "events", value: "12,000+", label: "", visible: true },
    { key: "creators", value: "2M+", label: "", visible: true },
    { key: "awards", value: "200+", label: "", visible: true },
  ],
};

/** Coerces whatever is stored (null, partial, malformed) into a full config. */
export function normalizeHeroStats(raw: unknown): HeroStatsConfig {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const rawItems = Array.isArray(obj.items) ? (obj.items as unknown[]) : [];
  const items = DEFAULT_HERO_STATS.items.map((def) => {
    const found = rawItems.find(
      (i): i is Record<string, unknown> => !!i && typeof i === "object" && (i as Record<string, unknown>).key === def.key,
    );
    if (!found) return { ...def };
    return {
      key: def.key,
      value: typeof found.value === "string" ? found.value.slice(0, 20) : def.value,
      label: typeof found.label === "string" ? found.label.slice(0, 40) : "",
      visible: typeof found.visible === "boolean" ? found.visible : true,
    };
  });
  return { visible: typeof obj.visible === "boolean" ? obj.visible : true, items };
}
