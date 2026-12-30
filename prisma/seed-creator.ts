import "dotenv/config";
import { auth, prisma } from "../src/lib/auth";
import { allocateTrackingCode } from "../src/lib/server/submission-tracking";

/**
 * Seeds one fully-populated CREATOR demo account so the creator-dashboard UI
 * (profile, projects, submissions, tickets, reviews, notifications, etc.) has
 * real data to render against. Safe to re-run — wipes and recreates its own
 * records only.
 *
 * Requires `npx tsx prisma/seed.ts` to have been run first (it creates the
 * "Sundance Film Festival 2026" + public demo festivals this script attaches
 * submissions/tickets to).
 */

export const CREATOR_CREDENTIALS = {
  name: "Amara Voss",
  email: "amara.voss@boxofficezone.dev",
  password: "Creator#Demo2026",
};

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function ensureCreatorUser() {
  let user = await prisma.user.findUnique({ where: { email: CREATOR_CREDENTIALS.email } });
  if (!user) {
    const result = await auth.api.signUpEmail({
      body: {
        name: CREATOR_CREDENTIALS.name,
        email: CREATOR_CREDENTIALS.email,
        password: CREATOR_CREDENTIALS.password,
      },
    });
    user = await prisma.user.findUniqueOrThrow({ where: { id: result.user.id } });
  }
  return prisma.user.update({
    where: { id: user.id },
    data: {
      role: "creator",
      creatorMembership: "pro",
      emailVerified: true,
      phone: "+1 415 555 0148",
      hasOrganizerAccount: false,
    },
  });
}

async function main() {
  const user = await ensureCreatorUser();
  console.log(`Seeding creator demo data for ${user.name} <${user.email}>`);

  // ── Reset previously seeded data for this user (idempotent re-run) ──────
  await prisma.project.deleteMany({ where: { creatorId: user.id } }); // cascades submissions/reviews/downloadRequests
  await prisma.notification.deleteMany({ where: { userId: user.id } });
  await prisma.creatorFavorite.deleteMany({ where: { creatorId: user.id } });
  await prisma.customList.deleteMany({ where: { creatorId: user.id } }); // cascades CustomListFestival
  await prisma.ticketOrder.deleteMany({ where: { buyerEmail: { equals: user.email, mode: "insensitive" } } });
  await prisma.creatorProfile.deleteMany({ where: { userId: user.id } }); // cascades child profile tables

  // ── Festivals to attach this creator's activity to ───────────────────────
  const sundance = await prisma.festival.findFirst({
    where: { name: "Sundance Film Festival 2026" },
    include: { categories: true, ticketTypes: true },
  });
  if (!sundance) {
    throw new Error('No "Sundance Film Festival 2026" found. Run `npx tsx prisma/seed.ts` first.');
  }
  const cannes = await prisma.festival.findFirst({
    where: { name: "Cannes Short Film Corner" },
    include: { categories: true, ticketTypes: true },
  });
  const tiff = await prisma.festival.findFirst({
    where: { name: "Toronto International Film Festival" },
    include: { categories: true, ticketTypes: true },
  });
  const bfi = await prisma.festival.findFirst({
    where: { name: "BFI London Film Festival" },
    include: { categories: true, ticketTypes: true },
  });

  const sundanceFeature = sundance.categories.find((c) => c.name === "Feature Film")!;
  const sundanceShort = sundance.categories.find((c) => c.name === "Short Film")!;

  const judges = await prisma.judge.findMany({ where: { festivalId: sundance.id } });
  const robertAnderson = judges.find((j) => j.name === "Robert Anderson");
  const michaelTorres = judges.find((j) => j.name === "Michael Torres");

  // ── Creator profile ───────────────────────────────────────────────────────
  const profile = await prisma.creatorProfile.create({
    data: {
      userId: user.id,
      username: `${slugify(user.name)}-${user.id.slice(0, 6)}`,
      designation: "Independent Filmmaker & Director",
      city: "Los Angeles",
      country: "United States",
      language: "English",
      companyName: "Voss Pictures LLC",
      companyRegistrationNumber: "LLC-2021-88213",
      companyVisibility: "private",
      registrationVisibility: "private",
      memberSince: "2023",
      bio: "Amara Voss is an independent writer-director whose work explores memory, migration, and family across intimate dramas and short-form fiction. Her debut feature The Last Ember premiered on the festival circuit in 2026.",
      phone: user.phone,
      address: "1740 N Vermont Ave, Suite 4",
      postalCode: "90027",
      profileImage: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&h=400&q=80",
      bannerImage: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=1600&h=500&q=80",
      isVerified: true,
      birthDate: "1992-04-18",
      livesIn: "Los Angeles, USA",
      gender: "Female",
      nationality: "American",
      zodiacSign: "Aries",
      married: "Single",
      children: "0",
      customFieldLabel: "Representation",
      customFieldValue: "Kessler Talent Agency",
      socialLinks: {
        create: [
          { platform: "Instagram", url: "https://instagram.com/amaravossfilms" },
          { platform: "IMDb", url: "https://imdb.com/name/nm9988123" },
          { platform: "Vimeo", url: "https://vimeo.com/amaravoss" },
          { platform: "LinkedIn", url: "https://linkedin.com/in/amaravoss" },
        ],
      },
      education: {
        create: [
          { degree: "MFA, Film Directing", institution: "AFI Conservatory", year: "2018", fieldOfStudy: "Directing", sortOrder: 0 },
          { degree: "BA, Cinema Studies", institution: "UCLA", year: "2014", fieldOfStudy: "Film Studies", sortOrder: 1 },
        ],
      },
      news: {
        create: [
          {
            title: "Amara Voss on Grief, Memory, and Making 'The Last Ember'",
            source: "IndieWire",
            date: "2026-06-18",
            url: "https://indiewire.example/amara-voss-the-last-ember",
            imageUrl: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=600&q=80",
            sortOrder: 0,
          },
          {
            title: "5 Filmmakers to Watch at Sundance 2026",
            source: "Filmmaker Magazine",
            date: "2026-06-25",
            url: "https://filmmakermagazine.example/5-to-watch-sundance-2026",
            sortOrder: 1,
          },
        ],
      },
      attachments: {
        create: [
          { title: "Amara Voss — Press Kit", fileSize: "4.2 MB", fileType: "pdf", url: "https://files.boxofficezone.example/press/amara-voss-press-kit.pdf", sortOrder: 0 },
          { title: "Director Resume", fileSize: "180 KB", fileType: "pdf", url: "https://files.boxofficezone.example/press/amara-voss-resume.pdf", sortOrder: 1 },
        ],
      },
      gallery: {
        create: [
          { url: "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=800&q=80", sortOrder: 0 },
          { url: "https://images.unsplash.com/photo-1500462918059-b1a0cb512f1d?auto=format&fit=crop&w=800&q=80", sortOrder: 1 },
          { url: "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=800&q=80", sortOrder: 2 },
        ],
      },
    },
  });

  // ── Projects ───────────────────────────────────────────────────────────
  const lastEmber = await prisma.project.create({
    data: {
      slug: `the-last-ember-${user.id.slice(0, 6)}`,
      title: "The Last Ember",
      creatorId: user.id,
      category: "Feature Film",
      categories: ["Feature Film", "Drama"],
      genres: ["Drama", "Family"],
      profileRoles: ["Director", "Producer", "Writer"],
      projectType: "Narrative Feature",
      completionYear: "2025",
      runtime: "96",
      country: "United States",
      city: "Los Angeles",
      language: "English",
      synopsis:
        "After her estranged father's sudden passing, a wildfire investigator returns to her hometown and uncovers a decades-old secret that reframes everything she believed about her family.",
      projectWebsite: "https://thelastember.example",
      coverImage: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=600&h=900&q=80",
      bannerImage: "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1600&h=600&q=80",
      trailerUrl: "https://vimeo.com/thelastember-trailer",
      mainProjectUrl: "https://vimeo.com/thelastember-screener",
      visibility: "public",
      filePrivacy: "public",
      downloadPermission: "request",
      credits: {
        create: [
          { role: "Director", name: "Amara Voss", sortOrder: 0 },
          { role: "Producer", name: "Amara Voss", sortOrder: 1 },
          { role: "Writer", name: "Amara Voss", sortOrder: 2 },
          { role: "Cinematographer", name: "Priya Nair", sortOrder: 3 },
          { role: "Editor", name: "Jonas Reed", sortOrder: 4 },
          { role: "Composer", name: "Malik Osei", sortOrder: 5 },
        ],
      },
      specs: {
        create: [
          { label: "Aspect Ratio", value: "2.39:1", sortOrder: 0 },
          { label: "Sound Mix", value: "5.1 Surround", sortOrder: 1 },
          { label: "Color", value: "Color", sortOrder: 2 },
          { label: "Shooting Format", value: "Digital (ARRI Alexa Mini)", sortOrder: 3 },
          { label: "Budget Range", value: "$250K – $500K", sortOrder: 4 },
        ],
      },
      awards: {
        create: [
          { festival: "Heartland International Film Festival", category: "Best Narrative Feature", year: "2025", type: "Winner", country: "USA", place: "Indianapolis, IN", date: "2025-10-12", sortOrder: 0 },
          { festival: "Sidewalk Film Festival", category: "Feature Competition", year: "2025", type: "Official Selection", country: "USA", sortOrder: 1 },
        ],
      },
      gallery: {
        create: [
          { url: "https://images.unsplash.com/photo-1500462918059-b1a0cb512f1d?auto=format&fit=crop&w=1200&q=80", type: "link", name: "Behind the scenes — night shoot", sortOrder: 0 },
          { url: "https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=1200&q=80", type: "link", name: "Production still", sortOrder: 1 },
          { url: "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=1200&q=80", type: "link", name: "On-set with cast", sortOrder: 2 },
        ],
      },
      attachments: {
        create: [
          { title: "The Last Ember — Press Kit (PDF)", url: "https://files.boxofficezone.example/press/last-ember-press-kit.pdf", fileType: "pdf", sortOrder: 0 },
          { title: "Screener Access Sheet", url: "https://files.boxofficezone.example/press/last-ember-screener-access.pdf", fileType: "pdf", sortOrder: 1 },
        ],
      },
      news: {
        create: [
          {
            newsName: "Amara Voss on Grief, Memory, and Making 'The Last Ember'",
            publisherName: "IndieWire",
            thumbnailUrl: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=400&q=80",
            newsUrl: "https://indiewire.example/amara-voss-the-last-ember",
            sortOrder: 0,
          },
        ],
      },
      accreditations: {
        create: [
          { organization: "Producers Guild of America", title: "Signatory Production", date: "2025-01-10", country: "USA", sortOrder: 0 },
        ],
      },
      socialLinks: {
        create: [
          { platform: "Instagram", url: "https://instagram.com/thelastemberfilm" },
          { platform: "Vimeo", url: "https://vimeo.com/thelastember" },
        ],
      },
    },
  });

  const paperBoats = await prisma.project.create({
    data: {
      slug: `paper-boats-${user.id.slice(0, 6)}`,
      title: "Paper Boats",
      creatorId: user.id,
      category: "Short Film",
      categories: ["Short Film", "Drama"],
      genres: ["Drama"],
      profileRoles: ["Director", "Writer"],
      projectType: "Narrative Short",
      completionYear: "2025",
      runtime: "14",
      country: "India",
      city: "Kochi",
      language: "Malayalam (English subtitles)",
      synopsis:
        "During monsoon season in Kochi, two estranged sisters are forced to spend one rain-soaked afternoon together, sorting through their late mother's belongings.",
      coverImage: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=600&h=900&q=80",
      bannerImage: "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1600&h=600&q=80",
      trailerUrl: "https://vimeo.com/paperboats-trailer",
      mainProjectUrl: "https://vimeo.com/paperboats-screener",
      visibility: "public",
      filePrivacy: "public",
      downloadPermission: "allow",
      credits: {
        create: [
          { role: "Director", name: "Amara Voss", sortOrder: 0 },
          { role: "Producer", name: "Riya Menon", sortOrder: 1 },
          { role: "Editor", name: "Jonas Reed", sortOrder: 2 },
        ],
      },
      specs: {
        create: [
          { label: "Aspect Ratio", value: "16:9", sortOrder: 0 },
          { label: "Shooting Format", value: "Digital 4K", sortOrder: 1 },
        ],
      },
      awards: {
        create: [{ festival: "Kerala Short Film Festival", category: "Best Short Film", year: "2025", type: "Winner", country: "India", sortOrder: 0 }],
      },
      gallery: {
        create: [
          { url: "https://images.unsplash.com/photo-1519452575417-564c1401ecc0?auto=format&fit=crop&w=1200&q=80", type: "link", sortOrder: 0 },
          { url: "https://images.unsplash.com/photo-1520962880247-cfaf541c8724?auto=format&fit=crop&w=1200&q=80", type: "link", sortOrder: 1 },
        ],
      },
      attachments: {
        create: [{ title: "Paper Boats — Press Kit (PDF)", url: "https://files.boxofficezone.example/press/paper-boats-press-kit.pdf", fileType: "pdf", sortOrder: 0 }],
      },
      socialLinks: {
        create: [{ platform: "Instagram", url: "https://instagram.com/paperboatsfilm" }],
      },
    },
  });

  const neonStatic = await prisma.project.create({
    data: {
      slug: `neon-static-${user.id.slice(0, 6)}`,
      title: "Neon Static",
      creatorId: user.id,
      category: "Short Film",
      categories: ["Short Film", "Sci-Fi"],
      genres: ["Sci-Fi", "Thriller"],
      profileRoles: ["Director"],
      projectType: "Narrative Short",
      completionYear: "2026",
      runtime: "9",
      country: "United States",
      city: "Austin",
      language: "English",
      synopsis: "A late-night radio DJ starts receiving broadcasts from a version of the city that hasn't happened yet.",
      coverImage: "https://images.unsplash.com/photo-1531306728370-e2ebd9d7bb99?auto=format&fit=crop&w=600&h=900&q=80",
      visibility: "draft",
      filePrivacy: "private",
      downloadPermission: "request",
      credits: { create: [{ role: "Director", name: "Amara Voss", sortOrder: 0 }] },
    },
  });

  // ── Submissions ────────────────────────────────────────────────────────
  await prisma.submission.create({
    data: {
      projectId: lastEmber.id,
      festivalId: sundance.id,
      trackingCode: await allocateTrackingCode(prisma, sundance.id),
      categoryId: sundanceFeature.id,
      creatorId: user.id,
      organizerId: sundance.organizerId,
      judgeId: robertAnderson?.id,
      submissionStatus: "In Consideration",
      selectionStatus: "Selected",
      statusNote: "Huge congratulations — please confirm your premiere slot with programming by July 20.",
      hasCertificate: true,
      address: "1740 N Vermont Ave, Suite 4",
      city: "Los Angeles",
      country: "United States",
      phone: user.phone,
      discountCode: "EARLYBIRD20",
      discountAmount: 14,
      totalPaid: 56,
      currency: "USD",
      deadlineLabel: "Last Deadline",
      deadlineAt: new Date("2026-05-30"),
      submittedAt: new Date("2026-05-24"),
      categoryFees: {
        create: [
          { categoryName: "Feature Drama", amount: 45, sortOrder: 0 },
          { categoryName: "Best Debut Feature", amount: 25, note: "Pro Member fee", sortOrder: 1 },
        ],
      },
    },
  });

  let lastEmberAtTiff: { id: string } | null = null;
  if (tiff) {
    const tiffFeature = tiff.categories.find((c) => c.name === "Feature Film")!;
    lastEmberAtTiff = await prisma.submission.create({
      data: {
        projectId: lastEmber.id,
        festivalId: tiff.id,
        trackingCode: await allocateTrackingCode(prisma, tiff.id),
        categoryId: tiffFeature.id,
        creatorId: user.id,
        organizerId: tiff.organizerId,
        submissionStatus: "In Consideration",
        selectionStatus: "Award/Prize Winner",
        statusNote: "Selected for the Discovery program and awarded Best First Feature.",
        hasCertificate: true,
        city: "Los Angeles",
        country: "United States",
        totalPaid: 65,
        currency: "USD",
        deadlineLabel: "Regular Deadline",
        submittedAt: new Date("2026-06-02"),
        categoryFees: { create: [{ categoryName: "Feature Film", amount: 65, sortOrder: 0 }] },
      },
    });
  }

  await prisma.submission.create({
    data: {
      projectId: paperBoats.id,
      festivalId: sundance.id,
      trackingCode: await allocateTrackingCode(prisma, sundance.id),
      categoryId: sundanceShort.id,
      creatorId: user.id,
      organizerId: sundance.organizerId,
      judgeId: michaelTorres?.id,
      submissionStatus: "In Consideration",
      selectionStatus: "Finalist",
      hasCertificate: false,
      city: "Kochi",
      country: "India",
      totalPaid: 30,
      currency: "USD",
      deadlineLabel: "Last Deadline",
      deadlineAt: new Date("2026-05-30"),
      submittedAt: new Date("2026-05-27"),
      categoryFees: { create: [{ categoryName: "Short Film", amount: 30, sortOrder: 0 }] },
    },
  });

  if (cannes) {
    const cannesShort = cannes.categories.find((c) => c.name === "Short Film")!;
    await prisma.submission.create({
      data: {
        projectId: paperBoats.id,
        festivalId: cannes.id,
        trackingCode: await allocateTrackingCode(prisma, cannes.id),
        categoryId: cannesShort.id,
        creatorId: user.id,
        organizerId: cannes.organizerId,
        submissionStatus: "In Consideration",
        selectionStatus: "Not Selected",
        hasCertificate: false,
        city: "Kochi",
        country: "India",
        totalPaid: 30,
        currency: "USD",
        submittedAt: new Date("2026-04-20"),
        categoryFees: { create: [{ categoryName: "Short Film", amount: 30, sortOrder: 0 }] },
      },
    });
  }

  await prisma.submission.create({
    data: {
      projectId: neonStatic.id,
      festivalId: sundance.id,
      trackingCode: await allocateTrackingCode(prisma, sundance.id),
      categoryId: sundanceShort.id,
      creatorId: user.id,
      organizerId: sundance.organizerId,
      submissionStatus: "In Consideration",
      selectionStatus: "Under Review",
      hasCertificate: false,
      city: "Austin",
      country: "United States",
      totalPaid: 30,
      currency: "USD",
      deadlineLabel: "Last Deadline",
      deadlineAt: new Date("2026-05-30"),
      submittedAt: new Date("2026-07-02"),
      categoryFees: { create: [{ categoryName: "Short Film", amount: 30, sortOrder: 0 }] },
    },
  });

  if (bfi) {
    const bfiShort = bfi.categories.find((c) => c.name === "Short Film")!;
    await prisma.submission.create({
      data: {
        projectId: paperBoats.id,
        festivalId: bfi.id,
        trackingCode: await allocateTrackingCode(prisma, bfi.id),
        categoryId: bfiShort.id,
        creatorId: user.id,
        organizerId: bfi.organizerId,
        submissionStatus: "Withdrawn",
        selectionStatus: "Under Review",
        isArchived: true,
        hasCertificate: false,
        city: "Kochi",
        country: "India",
        totalPaid: 22,
        currency: "USD",
        submittedAt: new Date("2026-03-15"),
        categoryFees: { create: [{ categoryName: "Short Film", amount: 22, sortOrder: 0 }] },
      },
    });
  }

  // ── Review (on the completed Sundance/Last Ember submission) ───────────
  const selectedSubmission = await prisma.submission.findFirst({
    where: { projectId: lastEmber.id, festivalId: sundance.id },
  });
  if (selectedSubmission) {
    await prisma.review.create({
      data: {
        submissionId: selectedSubmission.id,
        creatorId: user.id,
        festivalId: sundance.id,
        overall: 5,
        categoryRatings: { quality: 5, value: 4, communication: 5, hospitality: 4, networking: 5 },
        text: "Incredible experience end-to-end — the programming team was communicative from notification through premiere-day logistics. Would submit again in a heartbeat.",
        visibility: "public",
        response: "Thank you, Amara! It was a privilege to premiere The Last Ember this year — congratulations again.",
        responseDate: new Date("2026-06-15"),
      },
    });

    // Download request tied to the same submission, already approved.
    await prisma.downloadRequest.create({
      data: {
        submissionId: selectedSubmission.id,
        creatorId: user.id,
        organizerId: sundance.organizerId,
        status: "Approved",
        requestedAt: new Date("2026-06-05"),
        respondedAt: new Date("2026-06-06"),
      },
    });
  }

  const finalistSubmission = await prisma.submission.findFirst({
    where: { projectId: paperBoats.id, festivalId: sundance.id },
  });
  if (finalistSubmission) {
    await prisma.downloadRequest.create({
      data: {
        submissionId: finalistSubmission.id,
        creatorId: user.id,
        organizerId: sundance.organizerId,
        status: "Pending",
        requestedAt: new Date("2026-06-28"),
      },
    });
  }

  // ── Notifications ────────────────────────────────────────────────────
  await prisma.notification.createMany({
    data: [
      {
        userId: user.id,
        source: "Festival",
        title: "Submission Status Updated",
        body: `Your submission "The Last Ember" at ${sundance.name} changed to Selected.`,
        read: false,
      },
      {
        userId: user.id,
        source: "System",
        title: "Certificate Ready for Download",
        body: `Your official selection certificate for "The Last Ember" is now available on the Results & Certificates page.`,
        read: false,
      },
      {
        userId: user.id,
        source: "System",
        title: "Your Pro membership renews in 15 days",
        body: "Your Pro plan renews on Jul 22, 2026. Update your payment method if anything's changed.",
        read: false,
      },
      {
        userId: user.id,
        source: "System",
        title: "Download Request Approved",
        body: `${sundance.name} approved your download request for "The Last Ember".`,
        read: true,
      },
      {
        userId: user.id,
        source: "Super Admin",
        title: "Welcome to the new Creator Workspace",
        body: "Explore the refreshed dashboard and complete your profile to boost visibility with programmers.",
        read: true,
      },
      {
        userId: user.id,
        source: "System",
        title: "Leave a review for Sundance Film Festival 2026",
        body: `Now that "The Last Ember" has a result, share your experience with other creators.`,
        read: true,
      },
      {
        userId: user.id,
        source: "System",
        title: "Boost your visibility by 40%",
        body: "Complete your Personal Details to boost visibility to international festival programmers by 40%.",
        read: true,
      },
    ],
  });

  // ── Favorites & custom list ─────────────────────────────────────────────
  const favoriteTargets = [sundance, tiff, bfi].filter((f): f is NonNullable<typeof f> => Boolean(f));
  for (const f of favoriteTargets) {
    await prisma.creatorFavorite.upsert({
      where: { creatorId_festivalId: { creatorId: user.id, festivalId: f.id } },
      update: {},
      create: { creatorId: user.id, festivalId: f.id },
    });
  }

  const listTargets = [cannes, tiff, bfi].filter((f): f is NonNullable<typeof f> => Boolean(f));
  if (listTargets.length) {
    const list = await prisma.customList.create({
      data: { creatorId: user.id, name: "2027 Bucket List", description: "Festivals to target for Neon Static once picture-locked." },
    });
    await prisma.customListFestival.createMany({
      data: listTargets.map((f, i) => ({ listId: list.id, festivalId: f.id, sortOrder: i })),
    });
  }

  // ── Ticket orders (matched to this creator by buyerEmail) ──────────────
  // 1) Sundance already ended relative to "today" → renders as Expired.
  const sundanceTicket = sundance.ticketTypes.find((t) => t.name === "General Admission") ?? sundance.ticketTypes[0];
  if (sundanceTicket) {
    await prisma.ticketOrder.create({
      data: {
        festivalId: sundance.id,
        ticketTypeId: sundanceTicket.id,
        buyerName: user.name,
        buyerEmail: user.email,
        quantity: 1,
        unitPrice: sundanceTicket.price,
        total: sundanceTicket.price,
        status: "Confirmed",
        bookingRef: "BZCREATOR01",
        createdAt: new Date("2026-05-20"),
      },
    });
  }

  // 2) A future-dated public festival → renders as Active/Booked.
  const activeFestival = tiff ?? bfi;
  if (activeFestival && activeFestival.ticketTypes.length) {
    const paidTicket = activeFestival.ticketTypes[0];
    await prisma.ticketOrder.create({
      data: {
        festivalId: activeFestival.id,
        ticketTypeId: paidTicket.id,
        buyerName: user.name,
        buyerEmail: user.email,
        quantity: 2,
        unitPrice: paidTicket.price,
        total: Number(paidTicket.price) * 2,
        status: "Confirmed",
        bookingRef: "BZCREATOR02",
        createdAt: new Date("2026-06-30"),
      },
    });

    // 3) A complimentary pass on the same festival → renders as Free.
    const freeTicketType = await prisma.ticketType.create({
      data: {
        festivalId: activeFestival.id,
        name: "Community Free Pass",
        type: "free",
        price: 0,
        quantity: 50,
        sortOrder: activeFestival.ticketTypes.length,
      },
    });
    await prisma.ticketOrder.create({
      data: {
        festivalId: activeFestival.id,
        ticketTypeId: freeTicketType.id,
        buyerName: user.name,
        buyerEmail: user.email,
        quantity: 1,
        unitPrice: 0,
        total: 0,
        status: "Confirmed",
        bookingRef: "BZCREATOR03",
        createdAt: new Date("2026-07-01"),
      },
    });
  }

  console.log(
    `Seeded creator "${user.name}" <${user.email}>: profile, 3 projects, ${lastEmberAtTiff ? 6 : 5} submissions, 1 review, 2 download requests, 7 notifications, favorites/list, ticket orders.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
