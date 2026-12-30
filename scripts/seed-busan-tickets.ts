// One-off: properly configure the "Busan International Film Festival" demo/test
// festival's event dates, venue assignments, and ticket types (including the
// new per-session title field and ticket perks) so it has a complete, realistic
// example to look at. Safe to re-run.
//   npx tsx scripts/seed-busan-tickets.ts
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const festival = await prisma.festival.findFirst({
    where: { slug: "busan-international-film-festival" },
    include: { venues: { orderBy: { sortOrder: "asc" } }, eventDates: { orderBy: { sortOrder: "asc" } } },
  });
  if (!festival) throw new Error("Busan festival not found");

  const [openingCeremony, mainScreenings, closingGala] = festival.eventDates;
  const [busanCinemaCenters, cgvCentumCity, industryMarket] = festival.venues;

  // 1. Give each event date a proper session name + realistic public-facing
  //    times (the existing 2am/4am/5am values were clearly test placeholders).
  await prisma.festivalEventDate.update({
    where: { id: openingCeremony.id },
    data: { title: "Opening Ceremony", timingFrom: "18:00", timingTo: "21:00" },
  });
  await prisma.festivalEventDate.update({
    where: { id: mainScreenings.id },
    data: { title: "Main Screenings", timingFrom: "10:00", timingTo: "20:00" },
  });
  await prisma.festivalEventDate.update({
    where: { id: closingGala.id },
    data: { title: "Closing Gala", timingFrom: "17:00", timingTo: "21:00" },
  });
  console.log("Updated event date titles + times.");

  // 2. Assign each venue to the sessions it actually hosts.
  await prisma.festivalVenue.update({
    where: { id: busanCinemaCenters.id },
    data: { assignedDates: [openingCeremony.id, mainScreenings.id, closingGala.id] },
  });
  await prisma.festivalVenue.update({
    where: { id: cgvCentumCity.id },
    data: { assignedDates: [mainScreenings.id] },
  });
  await prisma.festivalVenue.update({
    where: { id: industryMarket.id },
    data: { assignedDates: [openingCeremony.id, mainScreenings.id] },
  });
  console.log("Assigned venues to sessions.");

  // Re-fetch dates with their new times for building TicketVenueDate rows below.
  const dates = await prisma.festivalEventDate.findMany({ where: { festivalId: festival.id } });
  const dateById = new Map(dates.map((d) => [d.id, d]));
  const toISODate = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

  type Slot = { venueId: string; edId: string };
  const venueDateRows = (slots: Slot[]) =>
    slots.map((s, i) => {
      const ed = dateById.get(s.edId)!;
      return {
        venueId: s.venueId,
        title: ed.title,
        date: toISODate(ed.date),
        time: ed.timingFrom,
        timeTo: ed.timingTo,
        sortOrder: i,
      };
    });

  // 3. Un-archive + properly configure the existing named ticket types (they
  //    already have real historical orders against them — updating in place
  //    keeps those orders valid instead of orphaning them).
  const ticketTypes = await prisma.ticketType.findMany({ where: { festivalId: festival.id } });
  const byName = (n: string) => ticketTypes.find((t) => t.name === n);

  const vip = byName("Festival Pass (All-Access)");
  const industry = byName("Industry / Market Badge");
  const opening = byName("Opening Gala");
  const student = byName("Student Day Pass");
  const testEvent = byName("Test Event");

  if (vip) {
    await prisma.ticketType.update({
      where: { id: vip.id },
      data: {
        archived: false,
        description: "All-access festival pass — every screening, both galas, and industry events across all three venues.",
        perks: [
          "Front-row seating at all screenings",
          "Access to Opening & Closing galas",
          "Invitation to industry receptions",
          "Official festival badge & catalogue",
        ],
        price: 45000,
        quantity: 300,
        sortOrder: 0,
      },
    });
    await prisma.ticketVenueDate.deleteMany({ where: { ticketTypeId: vip.id } });
    await prisma.ticketVenueDate.createMany({
      data: venueDateRows([
        { venueId: busanCinemaCenters.id, edId: openingCeremony.id },
        { venueId: busanCinemaCenters.id, edId: mainScreenings.id },
        { venueId: busanCinemaCenters.id, edId: closingGala.id },
      ]).map((r) => ({ ...r, ticketTypeId: vip.id })),
    });
  }

  if (industry) {
    await prisma.ticketType.update({
      where: { id: industry.id },
      data: {
        archived: false,
        description: "Full industry market accreditation for press, buyers, and delegates.",
        perks: [
          "Full industry market access",
          "Priority seating at all screenings",
          "Access to networking & delegate events",
          "Official delegate badge",
        ],
        price: 28000,
        quantity: 200,
        sortOrder: 1,
      },
    });
    await prisma.ticketVenueDate.deleteMany({ where: { ticketTypeId: industry.id } });
    await prisma.ticketVenueDate.createMany({
      data: venueDateRows([
        { venueId: industryMarket.id, edId: openingCeremony.id },
        { venueId: industryMarket.id, edId: mainScreenings.id },
      ]).map((r) => ({ ...r, ticketTypeId: industry.id })),
    });
  }

  if (opening) {
    await prisma.ticketType.update({
      where: { id: opening.id },
      data: {
        archived: false,
        description: "Single-night access to the Opening Ceremony red-carpet screening and after-party.",
        perks: ["Red-carpet Opening Ceremony screening", "Access to opening night reception", "Reserved seating"],
        price: 8000,
        quantity: 350,
        sortOrder: 2,
      },
    });
    await prisma.ticketVenueDate.deleteMany({ where: { ticketTypeId: opening.id } });
    await prisma.ticketVenueDate.createMany({
      data: venueDateRows([{ venueId: busanCinemaCenters.id, edId: openingCeremony.id }]).map((r) => ({ ...r, ticketTypeId: opening.id })),
    });
  }

  if (student) {
    await prisma.ticketType.update({
      where: { id: student.id },
      data: {
        archived: false,
        description: "Discounted single-day pass for students with valid ID.",
        perks: ["One day of public screenings", "Valid student ID required at check-in", "Standard seating"],
        price: 600,
        quantity: 400,
        sortOrder: 3,
      },
    });
    await prisma.ticketVenueDate.deleteMany({ where: { ticketTypeId: student.id } });
    await prisma.ticketVenueDate.createMany({
      data: venueDateRows([{ venueId: cgvCentumCity.id, edId: mainScreenings.id }]).map((r) => ({ ...r, ticketTypeId: student.id })),
    });
  }

  // Retire the placeholder — it has a real order against it, so archive
  // (hide from checkout) rather than delete, same rule the app itself uses.
  if (testEvent) {
    await prisma.ticketType.update({ where: { id: testEvent.id }, data: { archived: true } });
  }

  console.log("Configured ticket types: VIP Pass, Industry/Market Badge, General Admission, Student Day Pass. Archived Test Event.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
