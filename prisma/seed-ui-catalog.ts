/** Restore the bundled public catalogue on the isolated local UI database.
 * node --env-file=.env.development.local --import tsx prisma/seed-ui-catalog.ts
 */
import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { festivalData } from "../src/lib/data";
import { HOME_SLOTS } from "../src/lib/home-slots";
import { categoryDefaults } from "../src/lib/server/category-defaults";
import { festivalFilters } from "../src/lib/filters";

const url = new URL(process.env.DATABASE_URL!);
if (process.env.NODE_ENV === "production" || url.host !== "127.0.0.1:55439" || url.pathname !== "/postgres") {
  throw new Error("This sample catalogue is only for the local UI database.");
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url.href }) });
const today = new Date();
const day = (offset: number) => new Date(today.getTime() + offset * 86400000);
const slots = {
  hero: festivalData.filter(f => f.onHero),
  "showcase-new": festivalData.filter(f => ["NEW", "OPEN"].includes(f.badge)),
  "showcase-upcoming": festivalData.filter(f => f.badge === "SOON"),
  gallery: festivalData.filter(f => f.isOnHome),
};

async function seed() {
  await db.$transaction(async tx => {
    // Category pages can be missing even when the festival list is populated.
    const categories = await tx.categoryLandingPage.createMany({
      data: categoryDefaults,
      skipDuplicates: true,
    });
    console.log("Restored", categories.count, "missing category pages.");
    if ((await tx.eventType.count()) === 0) {
      // Same choices as the database-free /api/v1/event-types response.
      const options = (values: string[]) => values.filter(name => name !== "All")
        .map((name, sortOrder) => ({ name, sortOrder }));
      for (const type of options(festivalFilters.EVENT_TYPES)) {
        await tx.eventType.create({ data: {
          ...type,
          categories: { create: options(festivalFilters.CATEGORIES) },
          genres: { create: options(festivalFilters.GENRES) },
        } });
      }
    }
    if (await tx.festival.count()) {
      console.log("Festival list already populated. Existing festivals unchanged.");
      return;
    }
    for (const [index, f] of festivalData.entries()) {
      // The bundled 2026 dates have passed. Keep relative demo windows coherent.
      const opens = day(f.badge === "SOON" ? index + 2 : -1 - index);
      const closes = day(35 + index * 3);
      const event = day(60 + index * 3);
      const deadlineId = randomUUID();
      const homeSlots = Object.entries(slots).flatMap(([slot, list]) => {
        const sortOrder = list.indexOf(f);
        return sortOrder >= 0 && sortOrder < HOME_SLOTS[slot as keyof typeof slots].max
          ? [{ slot, sortOrder }] : [];
      });
      await tx.festival.create({
        data: {
          slug: f.slug!, name: f.name, description: f.description, location: f.location,
          organizer: { create: {
            id: randomUUID(), name: f.name + " Team", email: f.slug + "@catalog.example.test",
            role: "organizer", hasOrganizerAccount: true, emailVerified: true, createdAt: today, updatedAt: today,
          } },
          visibility: "public", approvalStatus: "approved", publishedAt: today,
          language: f.language, timezone: f.timezone, eventTypes: f.eventTypes, tags: f.tags,
          badge: f.badge, badgeIsManual: f.badge === "NEW", yearsRunning: f.yearsRunning,
          isVerified: f.isVerified, isAccredited: f.accrredited, membership: f.membership?.toLowerCase(),
          coverImage: f.image, logo: f.logo, isOnHome: f.isOnHome, isOnSponsoredGrid: f.isOnSponsoredGrid,
          isSponsored: f.isSponsored, hasTickets: f.hasTickets,
          openDate: opens, submissionCloseDate: closes, eventStartDate: event, eventEndDate: day(63 + index * 3),
          fromTime: f.fromTime, toTime: f.toTime,
          buyerCouponCode: f.buyerCouponCode, buyerCouponDiscount: f.buyerCouponDiscount?.toString(),
          creatorCouponCode: f.creatorCouponCode, creatorCouponDiscount: f.creatorCouponDiscount?.toString(),
          venues: { create: f.venues?.map(({name,address,mapUrl}, sortOrder) => ({name,address,mapUrl,sortOrder,assignedDates:[]})) },
          gallery: { create: f.gallery?.map((url, sortOrder) => ({url, sortOrder})) },
          rules: { create: f.rules?.map(({title,description}, sortOrder) => ({title,description,sortOrder})) },
          deadlines: { create: { id: deadlineId, title: "Regular Deadline", date: closes } },
          categories: { create: (f.categories?.length ? f.categories : [{name:f.category}]).map(({name}, sortOrder) => ({
            name, sortOrder, deadlineIds: [deadlineId], standardFee: "45", premiumFee: "25", proFee: "35", studentFee: "20",
          })) },
          homeSlots: { create: homeSlots },
          homeSpotlights: index === 0 ? { create: { photoUrl: f.image } } : undefined,
          sponsorshipSlots: f.isSponsored ? { create: { entityType: "festival", slot: "sponsor", sortOrder: index } } : undefined,
          ticketTypes: f.hasTickets ? { create: [
            { name: "VIP Pass", price: 250, quantity: 40 },
            { name: "Standard Pass", price: 95, quantity: 150 },
            { name: "General Admission", price: 35, quantity: 300 },
          ].map(t => ({...t, date: event.toISOString().slice(0,10), time: "18:00"})) } : undefined,
        },
      });
    }
    console.log("Restored", await tx.festival.count(), "festivals,", await tx.ticketType.count(), "ticket tiers,", await tx.homeSlot.count(), "home placements.");
  }, {timeout: 90000});
}

seed().finally(() => db.$disconnect());
