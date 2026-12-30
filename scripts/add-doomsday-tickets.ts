// One-off: adds ticket types to the Doomsday Festival. Run with:
//   npx tsx scripts/add-doomsday-tickets.ts
import "dotenv/config";
import { prisma } from "../src/lib/auth";

const FESTIVAL_ID = "cmthe55a30002qvme6yjddpff";

async function main() {
  const festival = await prisma.festival.findUnique({ where: { id: FESTIVAL_ID } });
  if (!festival) throw new Error("Doomsday Festival not found");

  const venue = await prisma.festivalVenue.findFirst({ where: { festivalId: FESTIVAL_ID } });
  const eventDates = await prisma.festivalEventDate.findMany({ where: { festivalId: FESTIVAL_ID }, orderBy: { sortOrder: "asc" } });

  const existing = await prisma.ticketType.findMany({ where: { festivalId: FESTIVAL_ID } });
  if (existing.length > 0) {
    console.log(`Doomsday Festival already has ${existing.length} ticket type(s) — skipping.`);
    return;
  }

  const now = new Date();
  const salesStart = now;
  const salesEnd = festival.eventEndDate ?? new Date(now.getTime() + 100 * 24 * 60 * 60 * 1000);

  await prisma.$transaction(async (tx) => {
    const dayPass = await tx.ticketType.create({
      data: {
        festivalId: FESTIVAL_ID,
        name: "Single Day Pass",
        type: "paid",
        description: "Access to all screenings and panels on your chosen day.",
        perks: ["Access to all screenings that day", "Entry to panels & Q&As", "Festival program guide"],
        price: 35,
        quantity: 500,
        salesStart,
        salesEnd,
        showRemaining: true,
        absorbFees: true,
        sortOrder: 0,
      },
    });

    const fullPass = await tx.ticketType.create({
      data: {
        festivalId: FESTIVAL_ID,
        name: "Full Festival Pass",
        type: "paid",
        description: "All-access pass covering every screening, panel, and the closing awards gala.",
        perks: [
          "Access to all 3 days of screenings",
          "Priority seating",
          "Entry to all panels & Q&As",
          "Invitation to the Awards Night & Closing Gala",
        ],
        price: 90,
        quantity: 300,
        salesStart,
        salesEnd,
        showRemaining: true,
        absorbFees: true,
        sortOrder: 1,
      },
    });

    const vipPass = await tx.ticketType.create({
      data: {
        festivalId: FESTIVAL_ID,
        name: "VIP Pass",
        type: "paid",
        description: "Full festival access plus VIP perks — reserved seating, filmmaker mixer, and festival merch.",
        perks: [
          "Everything in the Full Festival Pass",
          "Reserved front-row seating",
          "Invite-only filmmaker mixer",
          "Doomsday Festival merch pack",
        ],
        price: 175,
        quantity: 100,
        salesStart,
        salesEnd,
        showRemaining: true,
        absorbFees: true,
        sortOrder: 2,
      },
    });

    const awardsOnly = await tx.ticketType.create({
      data: {
        festivalId: FESTIVAL_ID,
        name: "Awards Night Only",
        type: "paid",
        description: "Entry to the closing Awards Night & Closing Gala only.",
        perks: ["Entry to Awards Night & Closing Gala", "Reception access"],
        price: 45,
        quantity: 150,
        date: eventDates[eventDates.length - 1]?.date?.toISOString().slice(0, 10),
        salesStart,
        salesEnd,
        showRemaining: true,
        absorbFees: true,
        sortOrder: 3,
      },
    });

    if (venue && eventDates.length > 0) {
      for (const t of [dayPass, fullPass, vipPass]) {
        await tx.ticketVenueDate.createMany({
          data: eventDates.map((ed, i) => ({
            ticketTypeId: t.id,
            venueId: venue.id,
            title: ed.title,
            date: ed.date!.toISOString().slice(0, 10),
            time: ed.timingFrom,
            timeTo: ed.timingTo,
            sortOrder: i,
          })),
        });
      }
      const closing = eventDates[eventDates.length - 1];
      await tx.ticketVenueDate.create({
        data: {
          ticketTypeId: awardsOnly.id,
          venueId: venue.id,
          title: closing.title,
          date: closing.date!.toISOString().slice(0, 10),
          time: closing.timingFrom,
          timeTo: closing.timingTo,
          sortOrder: 0,
        },
      });
    }
  });

  console.log("Created 4 ticket types for Doomsday Festival: Single Day Pass, Full Festival Pass, VIP Pass, Awards Night Only.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
