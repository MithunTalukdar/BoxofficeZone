// One-off: creates an organizer account (arkaroy301@gmail.com), grants it
// super admin access, and seeds a fully-filled sample festival owned by it.
// Run with:
//   npx tsx scripts/create-organizer-superadmin.ts
import "dotenv/config";
import { randomUUID } from "crypto";
import { auth, prisma } from "../src/lib/auth";
import { hashPassword } from "better-auth/crypto";

const EMAIL = "arkaroy301@gmail.com";
const PASSWORD = "tarakeswar";
const NAME = "Arka Roy";

async function generateUniqueSlug(base: string): Promise<string> {
  const cleanBase = base || `festival-${Date.now()}`;
  let candidate = cleanBase;
  for (let attempt = 0; attempt < 10; attempt++) {
    const taken = await prisma.festival.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!taken) return candidate;
    const suffix = Math.floor(1000 + Math.random() * 9000);
    candidate = `${cleanBase}-${suffix}`;
  }
  return `${cleanBase}-${Date.now()}`;
}

async function main() {
  let userId: string;
  const existingUser = await prisma.user.findFirst({ where: { email: { equals: EMAIL, mode: "insensitive" } } });

  if (existingUser) {
    userId = existingUser.id;
    console.log(`User ${EMAIL} already exists (id=${userId}) — resetting password to the requested one.`);

    const passwordHash = await hashPassword(PASSWORD);
    const credentialAccount = await prisma.account.findFirst({ where: { userId, providerId: "credential" } });
    if (credentialAccount) {
      await prisma.account.update({ where: { id: credentialAccount.id }, data: { password: passwordHash } });
    } else {
      await prisma.account.create({
        data: {
          id: randomUUID(),
          userId,
          accountId: userId,
          providerId: "credential",
          password: passwordHash,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      });
    }
  } else {
    const signUpResult = await auth.api.signUpEmail({
      body: { name: NAME, email: EMAIL, password: PASSWORD } as never,
    });
    userId = (signUpResult as { user: { id: string } }).user.id;
    console.log(`Created user ${EMAIL} (id=${userId}).`);
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      emailVerified: true,
      hasOrganizerAccount: true,
      isAdmin: true,
      isSuperAdmin: true,
      adminRoleId: null,
      organizerMembership: "premium",
    },
  });
  console.log(`Granted organizer + super admin access to ${user.email}.`);

  const existingFestival = await prisma.festival.findFirst({ where: { organizerId: userId } });
  if (existingFestival) {
    console.log(`Organizer already owns a festival ("${existingFestival.name}", slug=${existingFestival.slug}) — skipping festival creation.`);
    return;
  }

  const festivalName = "Golden Reel International Film Festival";
  const slug = await generateUniqueSlug("golden-reel-international-film-festival");

  const now = new Date();
  const openDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const submissionCloseDate = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
  const notificationDate = new Date(now.getTime() + 75 * 24 * 60 * 60 * 1000);
  const resultPublishDate = new Date(now.getTime() + 80 * 24 * 60 * 60 * 1000);
  const eventStartDate = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
  const eventEndDate = new Date(now.getTime() + 93 * 24 * 60 * 60 * 1000);

  const festival = await prisma.festival.create({
    data: {
      name: festivalName,
      slug,
      description:
        "The Golden Reel International Film Festival celebrates bold independent storytelling from filmmakers around the world. Now in its fifth edition, the festival showcases narrative features, documentaries, and short films across four days of screenings, panels, and awards.",
      location: "Los Angeles, California, USA",
      language: "English",
      timezone: "America/Los_Angeles",
      isOnline: false,
      eventMode: "physical",
      eventTypes: ["Feature Film", "Short Film", "Documentary"],
      yearsRunning: 5,
      openDate,
      submissionCloseDate,
      notificationDate,
      resultPublishDate,
      eventStartDate,
      eventEndDate,
      fromTime: "10:00",
      toTime: "22:00",
      currency: "USD ($)",
      phone: "+1 310 555 0134",
      email: "info@goldenreelfilmfest.com",
      website: "https://goldenreelfilmfest.com",
      address: "6801 Hollywood Blvd, Los Angeles, CA 90028, USA",
      companyName: "Golden Reel Media Group LLC",
      companyRegistrationNumber: "LLC-2021-889213",
      awardsDescription:
        "Best Feature Film, Best Documentary, Best Short Film, Best Director, Best Screenplay, Best Cinematography, and the Golden Reel Grand Jury Prize.",
      rulesDescription:
        "Submissions must be completed after January 1, 2024. All non-English dialogue requires English subtitles. Films previously submitted to the festival are not eligible for resubmission.",
      prospectiveAttendance: "8,000+",
      prospectiveSubmissions: "1,200+",
      prospectiveProjectsSelected: "150",
      prospectiveAwardsPresented: "12",
      tags: ["Independent", "Drama", "Documentary", "International"],
      hasTickets: true,
      dcpRequired: false,
      acceptDonation: true,
      showEntryFees: true,
      acceptSubmissions: true,
      allowMultipleSubmissions: true,
      requireScreenerLink: true,
      autoConfirm: false,
      publicResults: true,
      visibility: "public",
      approvalStatus: "approved",
      isVerified: true,
      organizerId: userId,
      categories: {
        create: [
          {
            name: "Feature Film",
            description: "Narrative or documentary features over 60 minutes.",
            standardFee: "45",
            proFee: "35",
            premiumFee: "25",
            studentFee: "20",
            runtimeType: "min",
            runtimeValue: "60",
          },
          {
            name: "Short Film",
            description: "Narrative, documentary, or experimental shorts under 40 minutes.",
            standardFee: "25",
            proFee: "20",
            premiumFee: "15",
            studentFee: "10",
            runtimeType: "max",
            runtimeMax: "40",
          },
          {
            name: "Documentary",
            description: "Feature-length or short-form documentaries.",
            standardFee: "35",
            proFee: "28",
            premiumFee: "20",
            studentFee: "15",
          },
        ],
      },
      deadlines: {
        create: [
          { title: "Early Bird Deadline", date: new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000), sortOrder: 0 },
          { title: "Regular Deadline", date: new Date(now.getTime() + 40 * 24 * 60 * 60 * 1000), sortOrder: 1 },
          { title: "Final Deadline", date: submissionCloseDate, sortOrder: 2 },
        ],
      },
      eventDates: {
        create: [
          { title: "Opening Night", date: eventStartDate, timingFrom: "18:00", timingTo: "23:00", sortOrder: 0 },
          { title: "Main Screenings", date: new Date(eventStartDate.getTime() + 24 * 60 * 60 * 1000), timingFrom: "10:00", timingTo: "22:00", sortOrder: 1 },
          { title: "Panels & Workshops", date: new Date(eventStartDate.getTime() + 2 * 24 * 60 * 60 * 1000), timingFrom: "10:00", timingTo: "18:00", sortOrder: 2 },
          { title: "Awards Ceremony & Closing Gala", date: eventEndDate, timingFrom: "17:00", timingTo: "23:00", sortOrder: 3 },
        ],
      },
      venues: {
        create: [
          {
            name: "TCL Chinese Theatre",
            address: "6925 Hollywood Blvd, Los Angeles, CA 90028",
            sortOrder: 0,
          },
        ],
      },
    },
  });

  console.log(`Created festival "${festival.name}" (slug=${festival.slug}, id=${festival.id}) owned by ${EMAIL}.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
