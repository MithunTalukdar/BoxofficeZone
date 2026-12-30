import "dotenv/config";
import { randomUUID } from "crypto";
import { auth, prisma } from "../src/lib/auth";
import { allocateTrackingCode } from "../src/lib/server/submission-tracking";

/**
 * Grants the CREATOR demo account (Amara Voss, amara.voss@boxofficezone.dev) organizer
 * access and seeds a festival she runs, so the organizer-dashboard UI has real data to
 * render when her account is switched into organizer mode. Safe to re-run — wipes and
 * recreates only the festival owned by her.
 *
 * Requires `npx tsx prisma/seed-creator.ts` to have been run first (it creates the
 * Amara Voss user this script attaches organizer data to).
 */

const AMARA_EMAIL = "amara.voss@boxofficezone.dev";

async function ensureOtherCreator(name: string, email: string) {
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
  const amara = await prisma.user.findUnique({ where: { email: AMARA_EMAIL } });
  if (!amara) {
    throw new Error(`No user found for ${AMARA_EMAIL}. Run \`npx tsx prisma/seed-creator.ts\` first.`);
  }
  await prisma.user.update({ where: { id: amara.id }, data: { hasOrganizerAccount: true } });
  console.log(`Granted organizer access to ${amara.name} <${amara.email}>`);

  // ── Reset any previously seeded festival owned by Amara (idempotent re-run) ──
  const existingFestival = await prisma.festival.findFirst({ where: { organizerId: amara.id } });
  if (existingFestival) {
    await prisma.submission.deleteMany({ where: { festivalId: existingFestival.id } });
    await prisma.judge.deleteMany({ where: { festivalId: existingFestival.id } });
    await prisma.discountCode.deleteMany({ where: { festivalId: existingFestival.id } });
    await prisma.ticketOrder.deleteMany({ where: { festivalId: existingFestival.id } });
    await prisma.ticketType.deleteMany({ where: { festivalId: existingFestival.id } });
    await prisma.festivalResult.deleteMany({ where: { festivalId: existingFestival.id } });
    await prisma.festival.delete({ where: { id: existingFestival.id } });
  }

  const festival = await prisma.festival.create({
    data: {
      slug: `berlin-underground-film-festival-2026-${amara.id.slice(0, 6)}`,
      name: "Berlin Underground Film Festival 2026",
      description:
        "A festival dedicated to bold, independent voices in narrative and documentary filmmaking, run out of Berlin's underground cinema scene.",
      location: "Berlin, Germany",
      language: "English",
      timezone: "Europe/Berlin",
      isOnline: false,
      eventTypes: ["Film Festival"],
      badge: "OPEN",
      isSponsored: false,
      isVerified: true,
      isAccredited: true,
      membership: "premium",
      yearsRunning: 6,
      openDate: new Date("2026-01-15"),
      submissionCloseDate: new Date("2026-06-10"),
      notificationDate: new Date("2026-07-10"),
      resultPublishDate: new Date("2026-07-20"),
      eventStartDate: new Date("2026-08-14"),
      eventEndDate: new Date("2026-08-23"),
      hasTickets: true,
      awardsDescription:
        "Grand Jury Prize: €10,000 cash + European distribution meetings\nBest Documentary: €5,000\nBest Short Film: €2,500",
      coverImage: "https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=1200&q=80",
      phone: "+49 30 555 0177",
      email: "submissions@berlincinema.org",
      website: "https://berlinundergroundfilm.example",
      organizerId: amara.id,
      visibility: "public",
      acceptSubmissions: true,
      allowMultipleSubmissions: true,
      autoConfirm: true,
      showEntryFees: true,
      currency: "EUR (€)",
      categories: {
        create: [
          { name: "Feature Film", sortOrder: 0 },
          { name: "Short Film", sortOrder: 1 },
        ],
      },
      rules: {
        create: [
          { title: "Premiere Status", description: "European or World premieres are strongly preferred.", sortOrder: 0 },
          { title: "Completion Date", description: "Films must have been completed after January 1, 2025.", sortOrder: 1 },
        ],
      },
    },
    include: { categories: true },
  });

  const featureCategory = festival.categories.find((c) => c.name === "Feature Film")!;
  const shortCategory = festival.categories.find((c) => c.name === "Short Film")!;

  const judgeData = [
    { name: "Ingrid Voss", email: "ingrid@berlinjudge.com", specialization: "Feature Films", isActive: true, acceptedAt: new Date("2026-02-01") },
    { name: "Kenji Watanabe", email: "kenji@berlinjudge.com", specialization: "Documentary", isActive: true, acceptedAt: new Date("2026-02-10") },
    { name: "Fatima Al-Sayed", email: "fatima@berlinjudge.com", specialization: "Short Films", isActive: true, acceptedAt: new Date("2026-03-01") },
    { name: "Lucas Bergman", email: "lucas@berlinjudge.com", specialization: "Experimental", isActive: false, acceptedAt: null },
  ];
  const judges: Record<string, Awaited<ReturnType<typeof prisma.judge.create>>> = {};
  for (const j of judgeData) {
    judges[j.name] = await prisma.judge.create({ data: { festivalId: festival.id, ...j } });
  }

  type MockSubmission = {
    project: string; runtime: string; creatorName: string; creatorEmail: string;
    phone: string; address: string; city: string; country: string;
    categories: { category: string; amount: number; note?: string }[];
    discountCode?: string; discountAmount?: number; totalPaid: number;
    lastDeadline: string; submitted: string; selectionStatus: string;
    statusNote: string; judgeName?: string; isShort: boolean;
  };

  const mockSubmissions: MockSubmission[] = [
    { project: "Midnight Cartography", runtime: "98 min", creatorName: "Hana Kessler", creatorEmail: "hana@email.com", phone: "+49 30 555 0812", address: "Torstrasse 45", city: "Berlin", country: "Germany", categories: [{ category: "Feature Drama", amount: 40 }], totalPaid: 40, lastDeadline: "2026-06-10", submitted: "2026-06-01", selectionStatus: "Under Review", statusNote: "", isShort: false },
    { project: "Static Bloom", runtime: "16 min", creatorName: "Theo Marchetti", creatorEmail: "theo@email.com", phone: "+39 06 555 0234", address: "Via del Corso 12", city: "Rome", country: "Italy", categories: [{ category: "Experimental Short", amount: 25 }], totalPaid: 25, lastDeadline: "2026-06-08", submitted: "2026-05-30", selectionStatus: "Selected", statusNote: "Striking visual language — confirmed for the Discovery showcase.", judgeName: "Fatima Al-Sayed", isShort: true },
    { project: "The Weight of Water", runtime: "84 min", creatorName: "Noor Haddad", creatorEmail: "noor@email.com", phone: "+961 1 555 0198", address: "Hamra Street 9", city: "Beirut", country: "Lebanon", categories: [{ category: "Documentary", amount: 45 }], totalPaid: 45, lastDeadline: "2026-06-05", submitted: "2026-05-28", selectionStatus: "Award/Prize Winner", statusNote: "Winner — Best Documentary. Distribution meetings to follow.", judgeName: "Kenji Watanabe", isShort: false },
    { project: "Concrete Lullabies", runtime: "21 min", creatorName: "Viktor Ilyin", creatorEmail: "viktor@email.com", phone: "+7 495 555 0623", address: "Tverskaya 8", city: "Moscow", country: "Russia", categories: [{ category: "Drama Short", amount: 25 }], totalPaid: 25, lastDeadline: "2026-06-03", submitted: "2026-05-25", selectionStatus: "Finalist", statusNote: "", isShort: true },
    { project: "Harbor Light", runtime: "102 min", creatorName: "Freya Lindqvist", creatorEmail: "freya@email.com", phone: "+46 8 555 0341", address: "Sveavagen 20", city: "Stockholm", country: "Sweden", categories: [{ category: "Feature Drama", amount: 40 }], totalPaid: 40, lastDeadline: "2026-05-30", submitted: "2026-05-20", selectionStatus: "Not Selected", statusNote: "", isShort: false },
    { project: "Paper Boats", runtime: "14 min", creatorName: "Amara Voss", creatorEmail: AMARA_EMAIL, phone: "+1 415 555 0148", address: "1740 N Vermont Ave, Suite 4", city: "Los Angeles", country: "United States", categories: [{ category: "Short Film", amount: 25 }], totalPaid: 25, lastDeadline: "2026-06-10", submitted: "2026-05-22", selectionStatus: "Under Review", statusNote: "", isShort: true },
  ];

  const seededSubmissions: Record<string, { id: string; creatorId: string }> = {};
  for (const m of mockSubmissions) {
    const creator = await ensureOtherCreator(m.creatorName, m.creatorEmail);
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
        organizerId: amara.id,
        judgeId: m.judgeName ? judges[m.judgeName].id : null,
        submissionStatus: "In Consideration",
        selectionStatus: m.selectionStatus,
        statusNote: m.statusNote || null,
        address: m.address,
        city: m.city,
        country: m.country,
        phone: m.phone,
        discountCode: m.discountCode ?? null,
        discountAmount: m.discountAmount ?? null,
        totalPaid: m.totalPaid,
        currency: "EUR",
        deadlineLabel: "Regular Deadline",
        deadlineAt: new Date(m.lastDeadline),
        submittedAt: new Date(m.submitted),
        categoryFees: {
          create: m.categories.map((c, i) => ({ categoryName: c.category, amount: c.amount, note: c.note ?? null, sortOrder: i })),
        },
      },
    });
    seededSubmissions[m.project] = { id: submission.id, creatorId: creator.id };
  }

  await prisma.festivalResult.createMany({
    data: [
      {
        festivalId: festival.id,
        edition: "2025 Annual",
        title: "2025 Official Selection & Award Winners",
        image: "https://images.unsplash.com/photo-1478720143022-9099477b867a?auto=format&fit=crop&w=600&q=80",
        selections: 28,
        awards: 6,
        status: "Published",
        publishedAt: new Date("2025-08-25"),
      },
    ],
  });

  const ticketTypeData = [
    { name: "General Admission", type: "paid", price: 18, quantity: 400, date: "2026-08-14" },
    { name: "Festival Pass (All Screenings)", type: "paid", price: 60, quantity: 150, date: "2026-08-14 to 2026-08-23" },
    { name: "Industry Pass", type: "paid", price: 45, quantity: 80, date: "2026-08-14 to 2026-08-23" },
  ];
  const ticketTypes: Record<string, Awaited<ReturnType<typeof prisma.ticketType.create>>> = {};
  for (const [i, t] of ticketTypeData.entries()) {
    ticketTypes[t.name] = await prisma.ticketType.create({
      data: { festivalId: festival.id, name: t.name, type: t.type, price: t.price, quantity: t.quantity, date: t.date, sortOrder: i },
    });
  }

  const ticketOrderData = [
    { buyerName: "Lena Fischer", buyerEmail: "lena@email.com", ticket: "Festival Pass (All Screenings)", qty: 1, date: "2026-06-15", status: "Confirmed" },
    { buyerName: "Marco Rossi", buyerEmail: "marco@email.com", ticket: "General Admission", qty: 3, date: "2026-06-14", status: "Confirmed" },
    { buyerName: "Priya Anand", buyerEmail: "priya.a@email.com", ticket: "Industry Pass", qty: 1, date: "2026-06-12", status: "Confirmed" },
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
        bookingRef: `BZAMARA${i}`,
        createdAt: new Date(o.date),
      },
    });
  }

  await prisma.discountCode.createMany({
    data: [
      { festivalId: festival.id, organizerId: amara.id, code: "BERLIN20", type: "percentage", value: 20, appliesTo: "submissions", maxUses: 80, currentUses: 22, expiryDate: new Date("2026-06-05"), status: "active" },
      { festivalId: festival.id, organizerId: amara.id, code: "INDIEWAIVE", type: "percentage", value: 0, appliesTo: "submissions", maxUses: 30, currentUses: 4, expiryDate: new Date("2026-06-08"), status: "active", isDeadlineWaiver: true, extendDays: 5, appliesToDeadlineLabel: "Regular Deadline" },
    ],
  });

  await prisma.notification.createMany({
    data: [
      { userId: amara.id, source: "System", title: "New Submission Received", body: `"Midnight Cartography" was submitted to Feature Drama at ${festival.name}.`, read: false },
      { userId: amara.id, source: "System", title: "New Ticket Sale", body: `3 ticket(s) sold for ${festival.name} — booking BZAMARA1.`, read: true },
      { userId: amara.id, source: "Super Admin", title: "Welcome to Organizer Mode", body: "You now have organizer access — manage submissions, judges, and results for Berlin Underground Film Festival 2026.", read: false },
    ],
  });

  const reviewData = [
    {
      project: "Static Bloom",
      overall: 5, quality: 5, value: 4, communication: 5, hospitality: 5, networking: 4,
      text: "Fantastic curatorial eye — the Discovery showcase was a perfect fit for this piece, and the team was responsive throughout.",
      response: "Thank you, Theo! Static Bloom was a real audience favorite this year.",
      responseDate: "2026-07-14",
    },
    {
      project: "The Weight of Water",
      overall: 5, quality: 5, value: 5, communication: 4, hospitality: 5, networking: 5,
      text: "Winning Best Documentary opened real distribution conversations. Grateful for how the jury engaged with the film.",
      response: null,
      responseDate: null,
    },
  ];
  for (const r of reviewData) {
    const sub = seededSubmissions[r.project];
    if (!sub) continue;
    await prisma.review.upsert({
      where: { submissionId: sub.id },
      update: {},
      create: {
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

  const downloadRequestData = [
    { project: "Static Bloom", status: "Approved", requestedAt: "2026-07-11", respondedAt: "2026-07-12" },
    { project: "Concrete Lullabies", status: "Pending", requestedAt: "2026-07-15", respondedAt: null },
  ];
  for (const d of downloadRequestData) {
    const sub = seededSubmissions[d.project];
    if (!sub) continue;
    await prisma.downloadRequest.upsert({
      where: { submissionId: sub.id },
      update: {},
      create: {
        submissionId: sub.id,
        creatorId: sub.creatorId,
        organizerId: amara.id,
        status: d.status,
        requestedAt: new Date(d.requestedAt),
        respondedAt: d.respondedAt ? new Date(d.respondedAt) : null,
      },
    });
  }

  console.log(
    `Seeded organizer festival "${festival.name}" for ${amara.name}: ${mockSubmissions.length} submissions, ${judgeData.length} judges, 1 result, ${ticketTypeData.length} ticket types, ${ticketOrderData.length} orders, 2 discount/waiver codes, 3 notifications, ${reviewData.length} reviews, ${downloadRequestData.length} download requests.`,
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
