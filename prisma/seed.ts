import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { randomUUID } from "crypto";
import { festivalData } from "../src/lib/data";
import { testimonialsData } from "../src/lib/testimonials";
import { allocateTrackingCode } from "../src/lib/server/submission-tracking";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const ORGANIZER_EMAIL = "soumyashisk@gmail.com";

function parseLooseDate(input: string | undefined): Date | null {
  if (!input) return null;
  // Handle ranges like "Jun 5-16, 2026" / "Sep 5-15, 2026" by taking the first date
  // component. Must run before the generic `new Date(...)` attempt below: V8 will
  // "successfully" but incorrectly parse some of these range strings (e.g. it reads
  // "Sep 5-15, 2026" as 2015), so the direct parse can't be trusted as a first pass.
  const match = input.match(/^([A-Za-z]+)\s+(\d+)(?:-\d+)?,\s*(\d{4})/);
  if (match) {
    const [, month, day, year] = match;
    const parsed = new Date(`${month} ${day}, ${year}`);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  const direct = new Date(input);
  if (!Number.isNaN(direct.getTime())) return direct;
  return null;
}

function slugifyPublic(input: string, suffix: string) {
  return `${input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")}-${suffix}`;
}

async function findOrCreateCreator(name: string, email: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return existing;
  const now = new Date();
  return prisma.user.create({
    data: {
      id: randomUUID(),
      name,
      email,
      emailVerified: true,
      role: "creator",
      creatorMembership: "free",
      hasOrganizerAccount: false,
      createdAt: now,
      updatedAt: now,
    },
  });
}

async function main() {
  const now = new Date();

  let organizer = await prisma.user.findUnique({ where: { email: ORGANIZER_EMAIL } });
  if (!organizer) {
    organizer = await prisma.user.findFirst({ orderBy: { createdAt: "asc" } });
  }
  if (!organizer) {
    throw new Error(
      `No user found to seed as organizer. Sign up at least one account (ideally ${ORGANIZER_EMAIL}) before seeding.`,
    );
  }
  organizer = await prisma.user.update({
    where: { id: organizer.id },
    data: { hasOrganizerAccount: true, role: "organizer" },
  });
  console.log(`Seeding festival data for organizer: ${organizer.name} <${organizer.email}>`);

  // Wipe any previously seeded festival owned by this organizer so the script is re-runnable.
  const existingFestival = await prisma.festival.findFirst({ where: { organizerId: organizer.id } });
  if (existingFestival) {
    await prisma.submission.deleteMany({ where: { festivalId: existingFestival.id } });
    await prisma.judge.deleteMany({ where: { festivalId: existingFestival.id } });
    await prisma.festival.delete({ where: { id: existingFestival.id } });
  }

  const festival = await prisma.festival.create({
    data: {
      slug: `sundance-film-festival-2026-${organizer.id.slice(0, 6)}`,
      name: "Sundance Film Festival 2026",
      description:
        "One of the most prestigious independent film festivals in the world, showcasing innovative storytelling and emerging talent.",
      location: "Park City, Utah, USA",
      language: "English",
      timezone: "America/Denver",
      isOnline: false,
      eventTypes: ["Film Festival"],
      badge: "OPEN",
      isSponsored: true,
      isVerified: true,
      isAccredited: true,
      membership: "premium",
      yearsRunning: 23,
      openDate: new Date("2026-01-01"),
      submissionCloseDate: new Date("2026-05-30"),
      notificationDate: new Date("2026-06-20"),
      resultPublishDate: new Date("2026-07-01"),
      eventStartDate: new Date("2026-06-05"),
      eventEndDate: new Date("2026-06-16"),
      hasTickets: true,
      awardsDescription:
        "Grand Jury Prize: $50,000 cash + distribution deal\nAudience Award: $25,000\nBest Short Film: $10,000 + festival circuit pass",
      coverImage: "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1200&q=80",
      phone: "+1 435 555 0100",
      email: "submissions@sundance-demo.example",
      website: "https://sundance-demo.example",
      organizerId: organizer.id,
      visibility: "public",
      acceptSubmissions: true,
      allowMultipleSubmissions: true,
      autoConfirm: true,
      showEntryFees: true,
      currency: "USD ($)",
      categories: {
        create: [
          { name: "Feature Film", description: "Narrative or documentary features with a runtime of 40 minutes or longer.", sortOrder: 0 },
          { name: "Short Film", description: "Narrative, documentary, animated, or experimental works under 40 minutes.", sortOrder: 1 },
        ],
      },
      rules: {
        create: [
          {
            title: "Language & Subtitles",
            description: "All films must be submitted in English or with English subtitles.",
            sortOrder: 0,
          },
          {
            title: "Completion Date",
            description: "Films must have been completed after January 1, 2025.",
            sortOrder: 1,
          },
        ],
      },
    },
    include: { categories: true },
  });

  const featureCategory = festival.categories.find((c) => c.name === "Feature Film")!;
  const shortCategory = festival.categories.find((c) => c.name === "Short Film")!;

  const judgeData = [
    { name: "Robert Anderson", email: "robert@judge.com", specialization: "Feature Films", isActive: true, acceptedAt: new Date("2026-01-15") },
    { name: "Lisa Park", email: "lisa@judge.com", specialization: "Documentary", isActive: true, acceptedAt: new Date("2026-02-01") },
    { name: "Michael Torres", email: "michael@judge.com", specialization: "Short Films", isActive: true, acceptedAt: new Date("2026-03-10") },
    { name: "Sarah Kim", email: "sarah@judge.com", specialization: "Animation", isActive: true, acceptedAt: new Date("2026-04-05") },
    { name: "James Wright", email: "james@judge.com", specialization: "Experimental", isActive: false, acceptedAt: null },
  ];
  const judges: Record<string, Awaited<ReturnType<typeof prisma.judge.create>>> = {};
  for (const j of judgeData) {
    judges[j.name] = await prisma.judge.create({
      data: { festivalId: festival.id, ...j },
    });
  }

  type MockSubmission = {
    project: string; runtime: string; creatorName: string; creatorEmail: string;
    phone: string; address: string; city: string; country: string;
    categories: { category: string; amount: number; note?: string }[];
    discountCode?: string; discountAmount?: number; totalPaid: number;
    lastDeadline: string; submitted: string; submissionStatus: string; selectionStatus: string;
    statusNote: string; judgeName?: string; isShort: boolean;
  };

  const mockSubmissions: MockSubmission[] = [
    { project: "The Last Dawn", runtime: "92 min", creatorName: "Sarah Mitchell", creatorEmail: "sarah@email.com", phone: "+1 213 555 0147", address: "1420 Sunset Blvd", city: "Los Angeles", country: "USA", categories: [{ category: "Feature Drama", amount: 45 }, { category: "Best Debut Feature", amount: 25, note: "Pro Member fee" }], discountCode: "CINE10", discountAmount: 7, totalPaid: 63, lastDeadline: "2026-05-30", submitted: "2026-06-10", submissionStatus: "In Consideration", selectionStatus: "Under Review", statusNote: "", isShort: false },
    { project: "Neon Requiem", runtime: "18 min", creatorName: "James Chen", creatorEmail: "james@email.com", phone: "+1 917 555 0233", address: "88 Canal St", city: "New York", country: "USA", categories: [{ category: "Thriller Short", amount: 30 }, { category: "Best Short Film", amount: 25, note: "Pro Member fee" }], totalPaid: 55, lastDeadline: "2026-05-28", submitted: "2026-06-09", submissionStatus: "In Consideration", selectionStatus: "Under Review", statusNote: "", isShort: true },
    { project: "Silent Reflections", runtime: "74 min", creatorName: "Priya Sharma", creatorEmail: "priya@email.com", phone: "+91 98200 55321", address: "42 Marine Drive", city: "Mumbai", country: "India", categories: [{ category: "Documentary", amount: 55 }, { category: "Best International Doc", amount: 30 }], totalPaid: 85, lastDeadline: "2026-05-25", submitted: "2026-06-08", submissionStatus: "In Consideration", selectionStatus: "Selected", statusNote: "Powerful storytelling. Please confirm screening slot.", judgeName: "Lisa Park", isShort: false },
    { project: "Cyber Horizon", runtime: "110 min", creatorName: "Alex Rivera", creatorEmail: "alex@email.com", phone: "+49 30 555 0412", address: "Unter den Linden 12", city: "Berlin", country: "Germany", categories: [{ category: "Sci-Fi Feature", amount: 40 }, { category: "Best VFX", amount: 20 }], totalPaid: 60, lastDeadline: "2026-05-22", submitted: "2026-06-07", submissionStatus: "In Consideration", selectionStatus: "Finalist", statusNote: "", isShort: false },
    { project: "Echoes of Silence", runtime: "22 min", creatorName: "Emma Laurent", creatorEmail: "emma@email.com", phone: "+33 1 555 0289", address: "15 Rue de Rivoli", city: "Paris", country: "France", categories: [{ category: "Drama Short", amount: 35 }], totalPaid: 35, lastDeadline: "2026-05-20", submitted: "2026-06-06", submissionStatus: "In Consideration", selectionStatus: "Not Selected", statusNote: "", isShort: true },
    { project: "Starlight Voyage", runtime: "15 min", creatorName: "David Kim", creatorEmail: "david@email.com", phone: "+82 2 555 0376", address: "Gangnam-daero 101", city: "Seoul", country: "South Korea", categories: [{ category: "Sci-Fi Short", amount: 30 }, { category: "Best Animation", amount: 56, note: "Pro Member fee" }], discountCode: "CINE10", discountAmount: 8, totalPaid: 78, lastDeadline: "2026-05-18", submitted: "2026-06-05", submissionStatus: "In Consideration", selectionStatus: "Award/Prize Winner", statusNote: "Award details to be confirmed.", judgeName: "Sarah Kim", isShort: true },
    { project: "Shadow of Doubt", runtime: "105 min", creatorName: "Maria Santos", creatorEmail: "maria@email.com", phone: "+351 21 555 0194", address: "Rua Augusta 300", city: "Lisbon", country: "Portugal", categories: [{ category: "Thriller Feature", amount: 60 }], totalPaid: 60, lastDeadline: "2026-05-15", submitted: "2026-06-04", submissionStatus: "In Consideration", selectionStatus: "Nominee", statusNote: "", isShort: false },
    { project: "Urban Rhythms", runtime: "60 min", creatorName: "Tom Williams", creatorEmail: "tom@email.com", phone: "+44 20 555 0523", address: "10 Carnaby Street", city: "London", country: "UK", categories: [{ category: "Music Documentary", amount: 35 }], totalPaid: 35, lastDeadline: "2026-05-12", submitted: "2026-06-03", submissionStatus: "In Consideration", selectionStatus: "Semi-Finalist", statusNote: "", isShort: false },
    { project: "Breaking Dawn", runtime: "12 min", creatorName: "Yuki Tanaka", creatorEmail: "yuki@email.com", phone: "+81 3 555 0681", address: "Shibuya 2-21", city: "Tokyo", country: "Japan", categories: [{ category: "Animation Short", amount: 30 }], totalPaid: 30, lastDeadline: "2026-05-10", submitted: "2026-06-02", submissionStatus: "In Consideration", selectionStatus: "Honourable Mention", statusNote: "", isShort: true },
    { project: "Frozen Memories", runtime: "88 min", creatorName: "Olga Petrov", creatorEmail: "olga@email.com", phone: "+7 495 555 0742", address: "Arbat Street 4", city: "Moscow", country: "Russia", categories: [{ category: "Drama Feature", amount: 45 }], totalPaid: 45, lastDeadline: "2026-05-08", submitted: "2026-06-01", submissionStatus: "In Consideration", selectionStatus: "Under Review", statusNote: "", isShort: false },
  ];

  const seededSubmissions: Record<string, { id: string; creatorId: string }> = {};
  for (const m of mockSubmissions) {
    const creator = await findOrCreateCreator(m.creatorName, m.creatorEmail);
    const slug = `${m.project.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${creator.id.slice(0, 6)}`;
    const project = await prisma.project.upsert({
      where: { slug },
      update: { title: m.project, runtime: m.runtime },
      create: { slug, title: m.project, runtime: m.runtime, creatorId: creator.id },
    });

    const submission = await prisma.submission.create({
      data: {
        projectId: project.id,
        festivalId: festival.id,
        trackingCode: await allocateTrackingCode(prisma, festival.id),
        categoryId: m.isShort ? shortCategory.id : featureCategory.id,
        creatorId: creator.id,
        organizerId: organizer.id,
        judgeId: m.judgeName ? judges[m.judgeName].id : null,
        submissionStatus: m.submissionStatus,
        selectionStatus: m.selectionStatus,
        statusNote: m.statusNote || null,
        address: m.address,
        city: m.city,
        country: m.country,
        phone: m.phone,
        discountCode: m.discountCode ?? null,
        discountAmount: m.discountAmount ?? null,
        totalPaid: m.totalPaid,
        currency: "USD",
        deadlineLabel: "Last Deadline",
        deadlineAt: new Date(m.lastDeadline),
        submittedAt: new Date(m.submitted),
        categoryFees: {
          create: m.categories.map((c, i) => ({
            categoryName: c.category,
            amount: c.amount,
            note: c.note ?? null,
            sortOrder: i,
          })),
        },
      },
    });
    seededSubmissions[m.project] = { id: submission.id, creatorId: creator.id };
  }

  // ── Reviews left by creators on this organizer's festival ────────────────
  await prisma.review.deleteMany({ where: { festivalId: festival.id } });
  const reviewData = [
    {
      project: "Silent Reflections",
      overall: 5, quality: 5, value: 4, communication: 5, hospitality: 4, networking: 5,
      text: "Beautifully organized selection process — the programming team gave thoughtful, specific feedback and premiere-day logistics were seamless.",
      response: "Thank you, Priya! Silent Reflections was one of the standout documentaries this year — congratulations again on the selection.",
      responseDate: "2026-06-18",
    },
    {
      project: "Starlight Voyage",
      overall: 5, quality: 5, value: 5, communication: 4, hospitality: 5, networking: 4,
      text: "Winning the award was a huge honor. Communication from the jury and coordination team was excellent throughout.",
      response: null,
      responseDate: null,
    },
    {
      project: "Cyber Horizon",
      overall: 4, quality: 4, value: 3, communication: 4, hospitality: 4, networking: 5,
      text: "Great networking opportunities as a finalist. Entry fee felt a bit steep relative to smaller festivals, but the exposure was worth it.",
      response: "Appreciate the honest feedback, Alex — we're reviewing our fee tiers for next year's edition.",
      responseDate: "2026-06-22",
    },
    {
      project: "Shadow of Doubt",
      overall: 4, quality: 4, value: 4, communication: 3, hospitality: 4, networking: 4,
      text: "Solid festival overall. Would have liked faster responses to email queries during the review period.",
      response: null,
      responseDate: null,
    },
  ];
  for (const r of reviewData) {
    const sub = seededSubmissions[r.project];
    if (!sub) continue;
    await prisma.review.create({
      data: {
        submissionId: sub.id,
        creatorId: sub.creatorId,
        festivalId: festival.id,
        overall: r.overall,
        categoryRatings: { quality: r.quality, value: r.value, communication: r.communication, hospitality: r.hospitality, networking: r.networking },
        text: r.text,
        visibility: "public",
        response: r.response,
        responseDate: r.responseDate ? new Date(r.responseDate) : null,
      },
    });
  }

  // ── Download requests awaiting/approved by this organizer ────────────────
  await prisma.downloadRequest.deleteMany({ where: { organizerId: organizer.id } });
  const downloadRequestData = [
    { project: "Silent Reflections", status: "Approved", requestedAt: "2026-06-12", respondedAt: "2026-06-13" },
    { project: "Starlight Voyage", status: "Pending", requestedAt: "2026-06-20", respondedAt: null },
    { project: "Cyber Horizon", status: "Pending", requestedAt: "2026-06-19", respondedAt: null },
    { project: "Echoes of Silence", status: "Rejected", requestedAt: "2026-06-11", respondedAt: "2026-06-12" },
  ];
  for (const d of downloadRequestData) {
    const sub = seededSubmissions[d.project];
    if (!sub) continue;
    await prisma.downloadRequest.create({
      data: {
        submissionId: sub.id,
        creatorId: sub.creatorId,
        organizerId: organizer.id,
        status: d.status,
        requestedAt: new Date(d.requestedAt),
        respondedAt: d.respondedAt ? new Date(d.respondedAt) : null,
      },
    });
  }

  await prisma.festivalResult.deleteMany({ where: { festivalId: festival.id } });
  await prisma.festivalResult.createMany({
    data: [
      {
        festivalId: festival.id,
        edition: "2025 Annual",
        title: "2025 Golden Laurel Winners List",
        image: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=600&q=80",
        selections: 42,
        awards: 14,
        status: "Published",
        publishedAt: new Date("2025-12-15"),
      },
      {
        festivalId: festival.id,
        edition: "2025 Spring",
        title: "Spring Edition Selection Announcement",
        image: "https://images.unsplash.com/photo-1478720143022-9099477b867a?auto=format&fit=crop&w=600&q=80",
        selections: 30,
        awards: 8,
        status: "Published",
        publishedAt: new Date("2025-06-10"),
      },
    ],
  });

  await prisma.ticketOrder.deleteMany({ where: { festivalId: festival.id } });
  await prisma.ticketType.deleteMany({ where: { festivalId: festival.id } });
  const ticketTypeData = [
    { name: "General Admission", type: "paid", price: 25, quantity: 1000, date: "2026-10-10" },
    { name: "VIP All-Access Pass", type: "paid", price: 99, quantity: 200, date: "2026-10-10 to 2026-10-15" },
    { name: "Student Pass", type: "paid", price: 15, quantity: 500, date: "2026-10-10 to 2026-10-15" },
    { name: "Industry Professional", type: "paid", price: 75, quantity: 100, date: "2026-10-10 to 2026-10-15" },
    { name: "Opening Night Gala", type: "paid", price: 150, quantity: 150, date: "2026-10-10" },
  ];
  const ticketTypes: Record<string, Awaited<ReturnType<typeof prisma.ticketType.create>>> = {};
  for (const [i, t] of ticketTypeData.entries()) {
    ticketTypes[t.name] = await prisma.ticketType.create({
      data: { festivalId: festival.id, name: t.name, type: t.type, price: t.price, quantity: t.quantity, date: t.date, sortOrder: i },
    });
  }

  const ticketOrderData = [
    { buyerName: "John Smith", buyerEmail: "john@email.com", ticket: "VIP All-Access Pass", qty: 2, date: "2026-06-10", status: "Confirmed" },
    { buyerName: "Emily Davis", buyerEmail: "emily@email.com", ticket: "General Admission", qty: 4, date: "2026-06-09", status: "Confirmed" },
    { buyerName: "Carlos Mendez", buyerEmail: "carlos@email.com", ticket: "Student Pass", qty: 1, date: "2026-06-08", status: "Confirmed" },
    { buyerName: "Sophie Chen", buyerEmail: "sophie@email.com", ticket: "Opening Night Gala", qty: 2, date: "2026-06-07", status: "Refunded" },
  ];
  for (const [i, o] of ticketOrderData.entries()) {
    const tt = ticketTypes[o.ticket];
    const unitPrice = Number(tt.price);
    await prisma.ticketOrder.create({
      data: {
        festivalId: festival.id,
        ticketTypeId: tt.id,
        buyerName: o.buyerName,
        buyerEmail: o.buyerEmail,
        quantity: o.qty,
        unitPrice,
        total: unitPrice * o.qty,
        status: o.status,
        bookingRef: `BZSEED${i}`,
        createdAt: new Date(o.date),
      },
    });
  }

  await prisma.discountCode.deleteMany({ where: { festivalId: festival.id } });
  await prisma.discountCode.createMany({
    data: [
      { festivalId: festival.id, organizerId: organizer.id, code: "EARLYBIRD20", type: "percentage", value: 20, appliesTo: "submissions", maxUses: 100, currentUses: 45, expiryDate: new Date("2026-07-31"), status: "active" },
      { festivalId: festival.id, organizerId: organizer.id, code: "PARTNER50", type: "fixed", value: 50, appliesTo: "submissions", maxUses: 50, currentUses: 12, expiryDate: new Date("2026-08-15"), status: "active" },
      { festivalId: festival.id, organizerId: organizer.id, code: "TICKETFREE", type: "percentage", value: 100, appliesTo: "tickets", maxUses: 30, currentUses: 30, expiryDate: new Date("2026-06-01"), status: "expired" },
      { festivalId: festival.id, organizerId: organizer.id, code: "SUMMER15", type: "percentage", value: 15, appliesTo: "both", maxUses: 200, currentUses: 8, expiryDate: new Date("2026-09-30"), status: "active" },
      { festivalId: festival.id, organizerId: organizer.id, code: "LATEPASS2026", type: "percentage", value: 0, appliesTo: "submissions", maxUses: 50, currentUses: 18, expiryDate: new Date("2026-07-15"), status: "active", isDeadlineWaiver: true, extendDays: 14, appliesToDeadlineLabel: "Late Deadline" },
      { festivalId: festival.id, organizerId: organizer.id, code: "EXTENDWEEK", type: "percentage", value: 0, appliesTo: "submissions", maxUses: 25, currentUses: 5, expiryDate: new Date("2026-06-30"), status: "active", isDeadlineWaiver: true, extendDays: 7, appliesToDeadlineLabel: "Regular Deadline" },
    ],
  });

  const demoCreator = await findOrCreateCreator("Sarah Mitchell", "sarah@email.com");
  await prisma.notification.deleteMany({ where: { userId: { in: [organizer.id, demoCreator.id] } } });
  await prisma.notification.createMany({
    data: [
      { userId: organizer.id, source: "System", title: "New Submission Received", body: `"Frozen Memories" was submitted to Feature Drama at ${festival.name}.`, read: false },
      { userId: organizer.id, source: "System", title: "New Ticket Sale", body: `4 ticket(s) sold for ${festival.name} — booking BZDEMO01.`, read: true },
      { userId: organizer.id, source: "Super Admin", title: "New Feature: Poster & Ad Creator", body: "Design professional festival posters and ads right inside your dashboard with the new Poster & Ad Creator.", read: true },
      { userId: demoCreator.id, source: "Festival", title: "Submission Status Updated", body: `Your submission status at ${festival.name} changed to Selected.`, read: false },
      { userId: demoCreator.id, source: "Super Admin", title: "Welcome to the new Creator Workspace", body: `Submissions for ${festival.name} are now open. Explore the refreshed dashboard and complete your profile to get started.`, read: true },
      { userId: demoCreator.id, source: "System", title: "Boost your visibility by 40%", body: "Complete your Personal Details to boost visibility to international festival programmers by 40%.", read: true },
    ],
  });

  console.log(`Seeded festival "${festival.name}" with ${mockSubmissions.length} submissions, ${judgeData.length} judges, 2 results, ${ticketTypeData.length} ticket types, ${ticketOrderData.length} orders, 6 discount/waiver codes, 6 notifications, ${reviewData.length} reviews, ${downloadRequestData.length} download requests.`);

  // ── Public demo festivals (for /festivals browse + detail pages) ──────
  const publicFestivalSources = festivalData.slice(0, 10);
  let publicCount = 0;
  for (const src of publicFestivalSources) {
    const orgEmail = `contact@${src.name.toLowerCase().replace(/[^a-z0-9]+/g, "")}.example`;
    let demoOrganizer = await prisma.user.findUnique({ where: { email: orgEmail } });
    if (!demoOrganizer) {
      demoOrganizer = await prisma.user.create({
        data: {
          id: randomUUID(),
          name: `${src.name} Team`,
          email: orgEmail,
          emailVerified: true,
          role: "organizer",
          hasOrganizerAccount: true,
          createdAt: now,
          updatedAt: now,
        },
      });
    }

    const slug = slugifyPublic(src.name, demoOrganizer.id.slice(0, 6));
    const existingPublic = await prisma.festival.findUnique({ where: { slug } });
    const submissionCloseDate = parseLooseDate(src.deadline);
    const openDate = parseLooseDate(src.openDate);
    const eventStartDate = parseLooseDate(src.eventDate);

    const publicFestivalData = {
      slug,
      name: src.name,
      description: `${src.name} is a premier ${(src.eventTypes ?? ["Film Festival"]).join(" / ")} in ${src.location}.`,
      location: src.location,
      language: src.language ?? "English",
      timezone: src.timezone ?? "UTC",
      eventTypes: src.eventTypes ?? [],
      tags: src.tags ?? [],
      badge: src.badge,
      isSponsored: !!src.isSponsored,
      isVerified: !!src.isVerified,
      isAccredited: !!src.accrredited,
      membership: (src.membership ?? "Pro").toLowerCase(),
      yearsRunning: src.yearsRunning ?? 1,
      openDate,
      submissionCloseDate,
      eventStartDate,
      eventEndDate: eventStartDate,
      fromTime: src.fromTime ?? null,
      toTime: src.toTime ?? null,
      hasTickets: !!src.hasTickets,
      creatorCouponCode: src.creatorCouponCode ?? null,
      creatorCouponDiscount: src.creatorCouponDiscount ? String(src.creatorCouponDiscount) : null,
      buyerCouponCode: src.buyerCouponCode ?? null,
      buyerCouponDiscount: src.buyerCouponDiscount ? String(src.buyerCouponDiscount) : null,
      coverImage: src.image,
      logo: src.logo,
      organizerId: demoOrganizer.id,
      visibility: "public",
      acceptSubmissions: true,
      isOnHome: !!src.isOnHome,
      isOnSponsoredGrid: !!src.isOnSponsoredGrid,
      currency: "USD ($)",
    };

    const publicFestival = existingPublic
      ? await prisma.festival.update({ where: { id: existingPublic.id }, data: publicFestivalData })
      : await prisma.festival.create({ data: publicFestivalData });

    // Submissions elsewhere (e.g. the creator demo seed) may reference this festival's
    // categories; clear them first so the category rows can be safely recreated below.
    await prisma.submission.deleteMany({ where: { festivalId: publicFestival.id } });
    await prisma.festivalCategory.deleteMany({ where: { festivalId: publicFestival.id } });
    await prisma.festivalDeadline.deleteMany({ where: { festivalId: publicFestival.id } });
    const regularDeadline = submissionCloseDate
      ? await prisma.festivalDeadline.create({
          data: { festivalId: publicFestival.id, title: "Regular Deadline", date: submissionCloseDate, sortOrder: 0 },
        })
      : null;

    const regularDeadlineIds = regularDeadline ? [regularDeadline.id] : [];
    await prisma.festivalCategory.create({
      data: { festivalId: publicFestival.id, name: "Feature Film", description: "Narrative or documentary features with a runtime of 40 minutes or longer.", deadlineIds: regularDeadlineIds, standardFee: "45", premiumFee: "30", proFee: "35", studentFee: "20", sortOrder: 0 },
    });
    await prisma.festivalCategory.create({
      data: { festivalId: publicFestival.id, name: "Short Film", description: "Narrative, documentary, animated, or experimental works under 40 minutes.", deadlineIds: regularDeadlineIds, standardFee: "30", premiumFee: "18", proFee: "22", studentFee: "12", sortOrder: 1 },
    });

    await prisma.festivalRule.deleteMany({ where: { festivalId: publicFestival.id } });
    await prisma.festivalRule.create({
      data: {
        festivalId: publicFestival.id,
        title: "Eligibility",
        description: "Entries must be completed after January 1, 2025 and not previously screened publicly.",
        sortOrder: 0,
      },
    });

    await prisma.festivalGallery.deleteMany({ where: { festivalId: publicFestival.id } });
    await prisma.festivalGallery.createMany({
      data: [src.image, src.logo].filter(Boolean).map((url, i) => ({ festivalId: publicFestival.id, url: url!, sortOrder: i })),
    });

    // A handful of demo festivals get real TicketType rows so buyer checkout has more than one festival to exercise.
    // Orders elsewhere (e.g. the creator demo seed) may reference these ticket types; clear first.
    await prisma.ticketOrder.deleteMany({ where: { festivalId: publicFestival.id } });
    await prisma.ticketType.deleteMany({ where: { festivalId: publicFestival.id } });
    if (["Cannes Short Film Corner", "Toronto International Film Festival", "BFI London Film Festival"].includes(src.name)) {
      const eventDateStr = eventStartDate ? eventStartDate.toISOString().slice(0, 10) : null;
      const tiers = [
        { name: "VIP Pass", price: 250, quantity: 40 },
        { name: "Standard Pass", price: 95, quantity: 150 },
        { name: "General Admission", price: 35, quantity: 300 },
      ];
      await prisma.ticketType.createMany({
        data: tiers.map((t, i) => ({
          festivalId: publicFestival.id,
          name: t.name,
          type: "paid",
          price: t.price,
          quantity: t.quantity,
          date: eventDateStr,
          time: "18:00",
          sortOrder: i,
        })),
      });
    }

    publicCount += 1;
  }

  console.log(`Seeded ${publicCount} public demo festivals for /festivals browse + detail pages.`);

  await seedTestimonials();
}

async function seedTestimonials() {
  let seededCount = 0;
  for (let i = 0; i < testimonialsData.length; i++) {
    const t = testimonialsData[i];
    const existing = await prisma.testimonial.findFirst({ where: { name: t.name, role: t.role } });
    const data = {
      name: t.name,
      role: t.role,
      location: t.location,
      image: t.image,
      quote: t.quote,
      targetLabel: t.targetLabel,
      targetValue: t.targetValue,
      category: t.category,
      iconType: t.iconType,
      rating: t.rating ?? null,
      featured: !!t.featured,
      isOnHome: !!t.isOnHome,
      order: i,
    };
    if (existing) {
      await prisma.testimonial.update({ where: { id: existing.id }, data });
    } else {
      await prisma.testimonial.create({ data });
    }
    seededCount += 1;
  }
  console.log(`Seeded ${seededCount} testimonials.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
