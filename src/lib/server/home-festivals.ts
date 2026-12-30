import { hasConfiguredDatabase } from "@/lib/db-configured";
import { applyTicketAvailability } from "@/lib/server/card-availability";
import { prisma } from "@/lib/auth";
import { festivalData } from "@/lib/data";
import { FESTIVAL_CARD_SELECT, mapFestivalCard, type FestivalCardData } from "@/lib/festival-mapper";
import { HOME_SLOTS, type HomeSlotId } from "@/lib/home-slots";
import { externalizeMedia } from "@/lib/media-externalize";
import { FESTIVAL_PUBLIC_WHERE } from "./public-festivals";

type FestivalSlot = Exclude<HomeSlotId, "projects">;
type Lists = Record<FestivalSlot, FestivalCardData[]>;

export function activeHomeWindow(now: Date) {
  return {
    AND: [
      { OR: [{ startAt: null }, { startAt: { lte: now } }] },
      { OR: [{ endAt: null }, { endAt: { gte: now } }] },
    ],
  };
}

export function previewFestivals(slot: FestivalSlot) {
  const picks = festivalData.filter(f => {
    if (slot === "hero") return f.onHero;
    if (slot === "showcase-new") return f.badge === "NEW" || f.badge === "OPEN";
    if (slot === "showcase-upcoming") return f.badge === "UPCOMING" || !f.badge;
    return f.isOnHome;
  });
  const fallback = slot === "showcase-upcoming" ? festivalData.slice(2) : festivalData;
  return (picks.length ? picks : fallback).slice(0, HOME_SLOTS[slot].max);
}

export async function getHomeFestivals() {
  const lists: Lists = { hero: [], "showcase-new": [], "showcase-upcoming": [], gallery: [] };
  const slots = Object.keys(lists) as FestivalSlot[];
  if (!hasConfiguredDatabase()) {
    for (const slot of slots) lists[slot] = previewFestivals(slot);
  } else {
    const limits = new Map((await prisma.homeSlotCapacity.findMany()).map(row => [row.slot, row.capacity]));
    const rows = await prisma.homeSlot.findMany({
      where: {
        slot: { in: slots },
        ...activeHomeWindow(new Date()),
        festival: { ...FESTIVAL_PUBLIC_WHERE, visibility: "public" },
      },
      select: { slot: true, festival: { select: FESTIVAL_CARD_SELECT } },
      orderBy: { sortOrder: "asc" },
    });
    await applyTicketAvailability(prisma, rows.flatMap(({ festival }) => festival ? [festival] : []));
    for (const { slot, festival } of rows) {
      const list = lists[slot as FestivalSlot];
      if (festival && list.length < (limits.get(slot) ?? HOME_SLOTS[slot as FestivalSlot].max))
        list.push(mapFestivalCard(festival));
    }
  }

  // Pick the three hero cards once per visit, before rendering the HTML.
  for (let i = lists.hero.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [lists.hero[i], lists.hero[j]] = [lists.hero[j], lists.hero[i]];
  }
  lists.hero = lists.hero.slice(0, 3);
  return externalizeMedia(lists);
}
