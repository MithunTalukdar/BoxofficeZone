// One-off: fills in the "Doomsday Festival" (owned by arkaroy301@gmail.com)
// with full, realistic data and publishes it. Run with:
//   npx tsx scripts/fill-doomsday-festival.ts
import "dotenv/config";
import { prisma } from "../src/lib/auth";

const FESTIVAL_ID = "cmthe55a30002qvme6yjddpff";

async function main() {
  const festival = await prisma.festival.findUnique({ where: { id: FESTIVAL_ID } });
  if (!festival) throw new Error("Doomsday Festival not found");

  const now = new Date();
  const openDate = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);
  const submissionCloseDate = new Date(now.getTime() + 55 * 24 * 60 * 60 * 1000);
  const notificationDate = new Date(now.getTime() + 70 * 24 * 60 * 60 * 1000);
  const resultPublishDate = new Date(now.getTime() + 75 * 24 * 60 * 60 * 1000);
  const eventStartDate = new Date(now.getTime() + 100 * 24 * 60 * 60 * 1000);
  const eventEndDate = new Date(now.getTime() + 103 * 24 * 60 * 60 * 1000);

  await prisma.$transaction(async (tx) => {
    await tx.festival.update({
      where: { id: FESTIVAL_ID },
      data: {
        description:
          "Doomsday Festival is an international showcase for horror, apocalyptic sci-fi, and dark thriller cinema. Across three days of screenings, filmmaker panels, and a closing awards night, we spotlight bold genre filmmakers pushing the boundaries of fear and speculative fiction.",
        location: "Austin, Texas, USA",
        language: "English",
        timezone: "America/Chicago",
        isOnline: false,
        eventMode: "physical",
        eventTypes: ["Feature Film", "Short Film", "Documentary"],
        yearsRunning: 2,
        openDate,
        submissionCloseDate,
        notificationDate,
        resultPublishDate,
        eventStartDate,
        eventEndDate,
        fromTime: "12:00",
        toTime: "23:59",
        currency: "USD ($)",
        phone: "+1 512 555 0192",
        email: "submissions@doomsdayfestival.com",
        website: "https://doomsdayfestival.com",
        address: "1000 Red River St, Austin, TX 78701, USA",
        companyName: "Doomsday Film Collective LLC",
        companyRegistrationNumber: "LLC-2024-551207",
        awardsDescription:
          "Best Horror Feature, Best Sci-Fi/Apocalyptic Feature, Best Short Film, Best Director, Best Practical Effects, Audience Choice Award, and the Doomsday Grand Prize.",
        rulesDescription:
          "Films must be completed after January 1, 2024. All non-English dialogue requires English subtitles. Genre focus: horror, thriller, sci-fi, and apocalyptic/dystopian themes. No pornographic or hate-speech content.",
        prospectiveAttendance: "3,500+",
        prospectiveSubmissions: "600+",
        prospectiveProjectsSelected: "70",
        prospectiveAwardsPresented: "7",
        tags: ["Horror", "Thriller", "Sci-Fi", "Apocalyptic", "Independent"],
        hasTickets: true,
        dcpRequired: false,
        acceptDonation: true,
        showEntryFees: true,
        acceptSubmissions: true,
        allowMultipleSubmissions: true,
        requireScreenerLink: true,
        autoConfirm: false,
        publicResults: true,
        isVerified: true,
        visibility: "public",
        approvalStatus: "approved",
      },
    });

    await tx.festivalCategory.createMany({
      data: [
        {
          festivalId: FESTIVAL_ID,
          name: "Horror Feature",
          description: "Narrative horror features over 60 minutes.",
          standardFee: "40",
          proFee: "32",
          premiumFee: "22",
          studentFee: "18",
          runtimeType: "min",
          runtimeValue: "60",
        },
        {
          festivalId: FESTIVAL_ID,
          name: "Sci-Fi / Apocalyptic Feature",
          description: "Feature-length speculative fiction, dystopian, or apocalyptic films.",
          standardFee: "40",
          proFee: "32",
          premiumFee: "22",
          studentFee: "18",
          runtimeType: "min",
          runtimeValue: "60",
        },
        {
          festivalId: FESTIVAL_ID,
          name: "Short Film",
          description: "Horror, thriller, or sci-fi shorts under 30 minutes.",
          standardFee: "20",
          proFee: "16",
          premiumFee: "12",
          studentFee: "8",
          runtimeType: "max",
          runtimeMax: "30",
        },
        {
          festivalId: FESTIVAL_ID,
          name: "Documentary",
          description: "Documentaries exploring horror culture, disaster, or speculative themes.",
          standardFee: "30",
          proFee: "24",
          premiumFee: "18",
          studentFee: "12",
        },
      ],
    });

    await tx.festivalDeadline.createMany({
      data: [
        { festivalId: FESTIVAL_ID, title: "Early Bird Deadline", date: new Date(now.getTime() + 15 * 24 * 60 * 60 * 1000), sortOrder: 0 },
        { festivalId: FESTIVAL_ID, title: "Regular Deadline", date: new Date(now.getTime() + 35 * 24 * 60 * 60 * 1000), sortOrder: 1 },
        { festivalId: FESTIVAL_ID, title: "Final Deadline", date: submissionCloseDate, sortOrder: 2 },
      ],
    });

    await tx.festivalEventDate.createMany({
      data: [
        { festivalId: FESTIVAL_ID, title: "Opening Night Screening", date: eventStartDate, timingFrom: "18:00", timingTo: "23:59", sortOrder: 0 },
        { festivalId: FESTIVAL_ID, title: "Main Screenings & Panels", date: new Date(eventStartDate.getTime() + 24 * 60 * 60 * 1000), timingFrom: "12:00", timingTo: "23:59", sortOrder: 1 },
        { festivalId: FESTIVAL_ID, title: "Awards Night & Closing Gala", date: eventEndDate, timingFrom: "18:00", timingTo: "23:59", sortOrder: 2 },
      ],
    });

    await tx.festivalVenue.create({
      data: {
        festivalId: FESTIVAL_ID,
        name: "Alamo Drafthouse Cinema",
        address: "1000 Red River St, Austin, TX 78701",
        sortOrder: 0,
      },
    });
  });

  const updated = await prisma.festival.findUnique({ where: { id: FESTIVAL_ID } });
  console.log(`Doomsday Festival is now fully filled and published: visibility=${updated!.visibility}, approvalStatus=${updated!.approvalStatus}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
