import "dotenv/config";
import { randomUUID } from "crypto";
import { prisma } from "../src/lib/auth";
import { allocateTrackingCode } from "../src/lib/server/submission-tracking";

/**
 * Seeds a fully-populated "Busan International Film Festival" demo festival —
 * every field/relation the public festival page and the organizer "Manage
 * Festival" dashboard can display or edit gets real data, so both surfaces can
 * be exercised end-to-end. Safe to re-run: deletes and recreates the festival
 * by slug (cascades to all child rows).
 */

const ORGANIZER_EMAIL = "arkaroy301@gmail.com";
// Matches the slug the generic public-demo-festival loop in prisma/seed.ts already
// created for "Busan International Film Festival" — we replace that record in place
// (reassigned to the real organizer account) instead of creating a duplicate entry.
const SLUG = "busan-international-film-festival-2ef5ea";

async function main() {
  const organizer = await prisma.user.findUnique({ where: { email: ORGANIZER_EMAIL } });
  if (!organizer) {
    throw new Error(`No user found for ${ORGANIZER_EMAIL}. Sign up that account first.`);
  }
  await prisma.user.update({
    where: { id: organizer.id },
    data: { hasOrganizerAccount: true, role: "organizer" },
  });

  const existing = await prisma.festival.findUnique({ where: { slug: SLUG } });
  if (existing) {
    await prisma.festival.delete({ where: { id: existing.id } });
  }

  const festival = await prisma.festival.create({
    data: {
      slug: SLUG,
      name: "Busan International Film Festival",
      description:
        "Asia's premier film festival, spotlighting bold new voices in Asian cinema alongside a curated selection of world cinema. Held annually on Haeundae Beach, BIFF combines red-carpet premieres, an industry market, and one of the region's most respected juried competitions.",
      location: "Busan, South Korea",
      language: "Korean",
      timezone: "Asia/Seoul",
      eventMode: "physical",
      eventTypes: ["Film Festival"],

      badge: "OPEN",
      isSponsored: true,
      isVerified: true,
      isAccredited: true,
      membership: "premium",
      yearsRunning: 30,

      openDate: new Date("2026-03-01"),
      submissionCloseDate: new Date("2026-07-31"),
      notificationDate: new Date("2026-09-10"),
      resultPublishDate: new Date("2026-09-15"),
      eventStartDate: new Date("2026-10-02"),
      eventEndDate: new Date("2026-10-11"),
      fromTime: "10 AM",
      toTime: "9 PM",

      hasTickets: true,
      creatorCouponCode: "BIFFCREATOR15",
      creatorCouponDiscount: "15",
      buyerCouponCode: "BIFFEARLY10",
      buyerCouponDiscount: "10",

      awardsDescription:
        "Celebrating excellence in Asian and world cinema. Winners are selected by an international jury across the New Currents, Kim Jiseok, and Documentary competitions, with cash prizes and distribution support.",
      coverImage: "https://images.unsplash.com/photo-1533929736458-ca588d08c8be?auto=format&fit=crop&w=1200&q=80",
      logo: "https://images.unsplash.com/photo-1533929736458-ca588d08c8be?auto=format&fit=crop&w=200&h=200&q=80",
      tags: ["Asian Cinema", "World Cinema", "Drama", "Documentary", "Independent"],

      phone: "+82 51 555 0180",
      email: "submissions@biff-demo.example",
      address: "1408 Haeundae-ro, Haeundae-gu, Busan, South Korea",
      website: "https://biff-demo.example",

      companyName: "Busan International Film Festival Organizing Committee",
      companyRegistrationNumber: "BIFF-1996-KR-0028",

      organizerId: organizer.id,

      visibility: "public",
      acceptSubmissions: true,
      allowMultipleSubmissions: true,
      requireScreenerLink: true,
      autoConfirm: true,
      publicResults: true,
      showEntryFees: true,
      dcpRequired: true,
      acceptDonation: true,
      trackingPrefix: "BIFF",
      trackingStartNumber: 1000,
      currency: "KRW (₩)",
      isOnHome: true,
      isOnSponsoredGrid: true,
    },
  });

  // ── Dates & Deadlines ──────────────────────────────────────────────────
  const earlyBird = await prisma.festivalDeadline.create({
    data: { festivalId: festival.id, title: "Early Bird Deadline", date: new Date("2026-06-15"), sortOrder: 0 },
  });
  const regular = await prisma.festivalDeadline.create({
    data: { festivalId: festival.id, title: "Regular Deadline", date: new Date("2026-07-31"), sortOrder: 1 },
  });
  const late = await prisma.festivalDeadline.create({
    data: { festivalId: festival.id, title: "Late Deadline", date: new Date("2026-08-15"), sortOrder: 2 },
  });

  await prisma.festivalEventDate.createMany({
    data: [
      { festivalId: festival.id, date: new Date("2026-10-02"), timingFrom: "10 AM", timingTo: "9 PM", sortOrder: 0 },
      { festivalId: festival.id, date: new Date("2026-10-06"), timingFrom: "10 AM", timingTo: "9 PM", sortOrder: 1 },
      { festivalId: festival.id, date: new Date("2026-10-11"), timingFrom: "10 AM", timingTo: "9 PM", sortOrder: 2 },
    ],
  });

  // ── Categories & Fees ──────────────────────────────────────────────────
  await prisma.festivalCategory.createMany({
    data: [
      {
        festivalId: festival.id,
        name: "New Currents (Feature Film)",
        description: "The festival's flagship competition for first or second features by emerging Asian directors.",
        deadlineIds: [earlyBird.id, regular.id, late.id],
        standardFee: "60", premiumFee: "45", proFee: "50", studentFee: "25",
        completionDate: "2025-01-01",
        projectOriginCountry: "", projectOriginCity: "", projectOriginState: "",
        studentOnly: false, password: "",
        runtimeType: "over", runtimeValue: "60", runtimeMax: "",
        projectTypes: ["Film", "Documentary"],
        sortOrder: 0,
      },
      {
        festivalId: festival.id,
        name: "Short Film Showcase",
        description: "Narrative, documentary, animated, or experimental works under 40 minutes from anywhere in the world.",
        deadlineIds: [earlyBird.id, regular.id],
        standardFee: "35", premiumFee: "25", proFee: "28", studentFee: "15",
        completionDate: "2025-01-01",
        projectOriginCountry: "", projectOriginCity: "", projectOriginState: "",
        studentOnly: false, password: "",
        runtimeType: "under", runtimeValue: "40", runtimeMax: "",
        projectTypes: ["Short Film", "Animation", "Music Video"],
        sortOrder: 1,
      },
      {
        festivalId: festival.id,
        name: "Wide Angle (Documentary)",
        description: "Feature and mid-length documentaries exploring Asian society, culture, and history.",
        deadlineIds: [regular.id, late.id],
        standardFee: "45", premiumFee: "30", proFee: "35", studentFee: "18",
        completionDate: "2025-01-01",
        projectOriginCountry: "", projectOriginCity: "", projectOriginState: "",
        studentOnly: false, password: "",
        runtimeType: "", runtimeValue: "", runtimeMax: "",
        projectTypes: ["Documentary"],
        sortOrder: 2,
      },
      {
        festivalId: festival.id,
        name: "Busan Student Films",
        description: "Open exclusively to currently enrolled film students worldwide — reduced fees, no runtime cap.",
        deadlineIds: [late.id],
        standardFee: "", premiumFee: "", proFee: "", studentFee: "10",
        completionDate: "2025-06-01",
        projectOriginCountry: "", projectOriginCity: "", projectOriginState: "",
        studentOnly: true, password: "",
        runtimeType: "", runtimeValue: "", runtimeMax: "",
        projectTypes: ["Film", "Short Film", "Documentary", "Animation"],
        sortOrder: 3,
      },
    ],
  });

  // ── Rules & Regulations ────────────────────────────────────────────────
  await prisma.festivalRule.createMany({
    data: [
      { festivalId: festival.id, title: "Language & Subtitles", description: "Films not in English or Korean must be submitted with English subtitles burned in.", sortOrder: 0 },
      { festivalId: festival.id, title: "Completion Date", description: "Entries must have been completed on or after January 1, 2025.", sortOrder: 1 },
      { festivalId: festival.id, title: "Premiere Status", description: "New Currents entries must be an International, Asian, or Korean premiere.", sortOrder: 2 },
      { festivalId: festival.id, title: "Screener Requirement", description: "A private online screener link (Vimeo password-protected preferred) is required at submission.", sortOrder: 3 },
    ],
  });

  // ── Venues ─────────────────────────────────────────────────────────────
  await prisma.festivalVenue.createMany({
    data: [
      { festivalId: festival.id, name: "Busan Cinema Center", address: "Suyeonggangbyeon-daero 120, Haeundae-gu, Busan", mapUrl: "https://maps.google.com/?q=Busan+Cinema+Center", assignedDates: ["2026-10-02", "2026-10-06", "2026-10-11"], sortOrder: 0 },
      { festivalId: festival.id, name: "CGV Centum City", address: "35 Centum nam-daero, Haeundae-gu, Busan", mapUrl: "https://maps.google.com/?q=CGV+Centum+City+Busan", assignedDates: ["2026-10-06"], sortOrder: 1 },
      { festivalId: festival.id, name: "Shinsegae Centum City (Industry Market)", address: "35 Centum nam-daero, Haeundae-gu, Busan", mapUrl: "https://maps.google.com/?q=Shinsegae+Centum+City", assignedDates: ["2026-10-11"], sortOrder: 2 },
    ],
  });

  // ── Organizers / Staff ─────────────────────────────────────────────────
  await prisma.festivalOrganizer.createMany({
    data: [
      { festivalId: festival.id, name: "Min-jun Park", designation: "Festival Director", sortOrder: 0 },
      { festivalId: festival.id, name: "Grace Yoon", designation: "Programming Director", sortOrder: 1 },
      { festivalId: festival.id, name: "David Cho", designation: "Head of Industry & Market Relations", sortOrder: 2 },
      { festivalId: festival.id, name: "Soo-ah Lim", designation: "Head of Submissions", sortOrder: 3 },
    ],
  });

  // ── Sponsors ───────────────────────────────────────────────────────────
  await prisma.festivalSponsor.createMany({
    data: [
      { festivalId: festival.id, title: "CJ ENM", logo: "https://images.unsplash.com/photo-1560179707-f14e90ef3623?auto=format&fit=crop&w=200&h=200&q=80", sortOrder: 0 },
      { festivalId: festival.id, title: "Lotte Cultureworks", logo: "https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?auto=format&fit=crop&w=200&h=200&q=80", sortOrder: 1 },
      { festivalId: festival.id, title: "Busan Metropolitan City", logo: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=200&h=200&q=80", sortOrder: 2 },
      { festivalId: festival.id, title: "Korean Film Council (KOFIC)", logo: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=200&h=200&q=80", sortOrder: 3 },
    ],
  });

  // ── News ───────────────────────────────────────────────────────────────
  await prisma.festivalNews.createMany({
    data: [
      { festivalId: festival.id, newsName: "BIFF Unveils Star-Studded Opening Night Lineup for 2026", publisherName: "Variety", thumbnailUrl: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=400&q=80", newsUrl: "https://biff-demo.example/press/opening-night-lineup", sortOrder: 0 },
      { festivalId: festival.id, newsName: "New Currents Competition Expands Jury for 30th Edition", publisherName: "The Hollywood Reporter", thumbnailUrl: "https://images.unsplash.com/photo-1478720143022-9099477b867a?auto=format&fit=crop&w=400&q=80", newsUrl: "https://biff-demo.example/press/new-currents-jury", sortOrder: 1 },
      { festivalId: festival.id, newsName: "Busan Cinema Center Announces Expanded Industry Market", publisherName: "Screen International", thumbnailUrl: "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=400&q=80", newsUrl: "https://biff-demo.example/press/industry-market-expansion", sortOrder: 2 },
    ],
  });

  // ── Social Links ───────────────────────────────────────────────────────
  await prisma.festivalSocialLink.createMany({
    data: [
      { festivalId: festival.id, platform: "Instagram", url: "https://instagram.com/biff_demo" },
      { festivalId: festival.id, platform: "Twitter", url: "https://twitter.com/biff_demo" },
      { festivalId: festival.id, platform: "Facebook", url: "https://facebook.com/biff.demo" },
      { festivalId: festival.id, platform: "YouTube", url: "https://youtube.com/@biff_demo" },
      { festivalId: festival.id, platform: "Vimeo", url: "https://vimeo.com/biffdemo" },
      { festivalId: festival.id, platform: "IMDb", url: "https://www.imdb.com/festival/biff-demo" },
    ],
  });

  // ── Accreditations ─────────────────────────────────────────────────────
  await prisma.festivalAccreditation.createMany({
    data: [
      { festivalId: festival.id, type: "fiapf", sortOrder: 0 },
      { festivalId: festival.id, type: "imdb", sortOrder: 1 },
      {
        festivalId: festival.id, type: "custom",
        title: "Busan Cinema Fund Qualifying",
        subtitle: "Winners eligible for post-production grant funding",
        logo: null,
        sortOrder: 2,
      },
    ],
  });

  // ── Gallery ────────────────────────────────────────────────────────────
  await prisma.festivalGallery.createMany({
    data: [
      { festivalId: festival.id, url: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1200&q=80", sortOrder: 0 },
      { festivalId: festival.id, url: "https://images.unsplash.com/photo-1478720143022-9099477b867a?auto=format&fit=crop&w=1200&q=80", sortOrder: 1 },
      { festivalId: festival.id, url: "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1200&q=80", sortOrder: 2 },
      { festivalId: festival.id, url: "https://images.unsplash.com/photo-1524712245354-2c4e5e7121c0?auto=format&fit=crop&w=1200&q=80", sortOrder: 3 },
      { festivalId: festival.id, url: "https://images.unsplash.com/photo-1533929736458-ca588d08c8be?auto=format&fit=crop&w=1200&q=80", sortOrder: 4 },
    ],
  });

  // ── Attachments ────────────────────────────────────────────────────────
  await prisma.festivalAttachment.createMany({
    data: [
      { festivalId: festival.id, title: "BIFF 2026 Festival Prospectus", url: "https://biff-demo.example/files/prospectus-2026.pdf", type: "link", sortOrder: 0 },
      { festivalId: festival.id, title: "New Currents Submission Guidelines", url: "https://biff-demo.example/files/new-currents-guidelines.pdf", type: "link", sortOrder: 1 },
    ],
  });

  // Note: no FestivalResult is seeded — results only make sense once the
  // festival's deadlines have actually passed and it's been judged.

  // ── Judges ─────────────────────────────────────────────────────────────
  await prisma.judge.createMany({
    data: [
      { festivalId: festival.id, name: "Hana Kobayashi", email: "hana.kobayashi@judge-demo.example", specialization: "New Currents", bio: "Programmer and critic specializing in emerging East Asian directors.", profileImage: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=200&h=200&q=80", isActive: true, acceptedAt: new Date("2026-02-01") },
      { festivalId: festival.id, name: "Wei Zhang", email: "wei.zhang@judge-demo.example", specialization: "Documentary", bio: "Documentary filmmaker and juror at several regional festivals.", profileImage: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=200&h=200&q=80", isActive: true, acceptedAt: new Date("2026-02-10") },
      { festivalId: festival.id, name: "Isabelle Moreau", email: "isabelle.moreau@judge-demo.example", specialization: "World Cinema", bio: "Festival programmer with a focus on cross-cultural narrative features.", profileImage: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&h=200&q=80", isActive: true, acceptedAt: new Date("2026-03-01") },
      { festivalId: festival.id, name: "Jae-won Seo", email: "jaewon.seo@judge-demo.example", specialization: "Short Film", bio: "Editor and short-form curator for regional cinema showcases.", profileImage: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&h=200&q=80", isActive: false, acceptedAt: null },
    ],
  });

  // ── Ticket Types ───────────────────────────────────────────────────────
  await prisma.ticketType.createMany({
    data: [
      { festivalId: festival.id, name: "General Admission", type: "paid", description: "Single-screening general seating.", price: 12000, quantity: 3000, date: "2026-10-02 to 2026-10-11", time: "Varies by screening", salesStart: new Date("2026-07-01T09:00:00"), salesEnd: new Date("2026-10-11T21:00:00"), showRemaining: true, absorbFees: true, sortOrder: 0 },
      { festivalId: festival.id, name: "Festival Pass (All-Access)", type: "paid", description: "Unlimited screenings for the full festival run.", price: 180000, quantity: 500, date: "2026-10-02 to 2026-10-11", time: "All sessions", salesStart: new Date("2026-07-01T09:00:00"), salesEnd: new Date("2026-10-01T21:00:00"), showRemaining: true, absorbFees: true, sortOrder: 1 },
      { festivalId: festival.id, name: "Industry / Market Badge", type: "paid", description: "Access to the industry market, panels, and networking events.", price: 250000, quantity: 300, date: "2026-10-02 to 2026-10-11", time: "All sessions", salesStart: new Date("2026-07-01T09:00:00"), salesEnd: new Date("2026-09-25T21:00:00"), showRemaining: true, absorbFees: false, sortOrder: 2 },
      { festivalId: festival.id, name: "Opening Gala", type: "paid", description: "Opening night red-carpet screening and reception.", price: 90000, quantity: 400, date: "2026-10-02", time: "7 PM", salesStart: new Date("2026-07-01T09:00:00"), salesEnd: new Date("2026-10-02T18:00:00"), showRemaining: true, absorbFees: true, sortOrder: 3 },
      { festivalId: festival.id, name: "Student Day Pass", type: "paid", description: "Discounted single-day access for enrolled students with valid ID.", price: 6000, quantity: 600, date: "2026-10-02 to 2026-10-11", time: "Varies by screening", salesStart: new Date("2026-07-01T09:00:00"), salesEnd: new Date("2026-10-11T21:00:00"), showRemaining: true, absorbFees: true, sortOrder: 4 },
    ],
  });

  // ── Ticket Orders ──────────────────────────────────────────────────────
  const ticketTypesByName: Record<string, { id: string; price: unknown }> = {};
  for (const tt of await prisma.ticketType.findMany({ where: { festivalId: festival.id } })) {
    ticketTypesByName[tt.name] = { id: tt.id, price: tt.price };
  }

  const ticketOrderData = [
    { buyerName: "Ji-woo Han", buyerEmail: "jiwoo.han@buyer-demo.example", buyerPhone: "+82 10 2345 6789", ticket: "General Admission", qty: 2, checkedIn: 2, date: "2026-09-02", status: "Confirmed", discountCode: "BIFFEARLY10" },
    { buyerName: "Noah Bennett", buyerEmail: "noah.bennett@buyer-demo.example", buyerPhone: "+1 415 555 0142", ticket: "Festival Pass (All-Access)", qty: 1, checkedIn: 0, date: "2026-08-20", status: "Confirmed", discountCode: "BIFFEARLY10" },
    { buyerName: "Seo-yeon Kim", buyerEmail: "seoyeon.kim@buyer-demo.example", buyerPhone: "+82 10 3456 7890", ticket: "Opening Gala", qty: 2, checkedIn: 2, date: "2026-09-15", status: "Confirmed" },
    { buyerName: "Lucas Meyer", buyerEmail: "lucas.meyer@buyer-demo.example", buyerPhone: "+49 176 5550142", ticket: "Industry / Market Badge", qty: 1, checkedIn: 0, date: "2026-08-25", status: "Confirmed" },
    { buyerName: "Hana Fujimori", buyerEmail: "hana.fujimori@creator-demo.example", buyerPhone: "+81 90 1234 5678", ticket: "General Admission", qty: 4, checkedIn: 0, date: "2026-09-28", status: "Confirmed" },
    { buyerName: "Min-ji Oh", buyerEmail: "minji.oh@buyer-demo.example", buyerPhone: "+82 10 4567 8901", ticket: "Student Day Pass", qty: 1, checkedIn: 1, date: "2026-09-10", status: "Confirmed" },
    { buyerName: "Ethan Walker", buyerEmail: "ethan.walker@buyer-demo.example", buyerPhone: "+44 7700 900142", ticket: "General Admission", qty: 3, checkedIn: 0, date: "2026-09-30", status: "Confirmed" },
    { buyerName: "Yu-na Baek", buyerEmail: "yuna.baek@buyer-demo.example", buyerPhone: "+82 10 5678 9012", ticket: "Festival Pass (All-Access)", qty: 2, checkedIn: 1, date: "2026-09-05", status: "Confirmed" },
    { buyerName: "Olivia Carter", buyerEmail: "olivia.carter@buyer-demo.example", buyerPhone: "+1 212 555 0198", ticket: "Opening Gala", qty: 1, checkedIn: 0, date: "2026-09-18", status: "Refunded" },
    { buyerName: "Tae-yang Jung", buyerEmail: "taeyang.jung@buyer-demo.example", buyerPhone: "+82 10 6789 0123", ticket: "Student Day Pass", qty: 2, checkedIn: 0, date: "2026-10-01", status: "Confirmed" },
  ];

  for (const [i, o] of ticketOrderData.entries()) {
    const tt = ticketTypesByName[o.ticket];
    const unitPrice = Number(tt.price);
    await prisma.ticketOrder.create({
      data: {
        festivalId: festival.id,
        ticketTypeId: tt.id,
        buyerName: o.buyerName,
        buyerEmail: o.buyerEmail,
        buyerPhone: o.buyerPhone,
        quantity: o.qty,
        unitPrice,
        total: unitPrice * o.qty,
        currency: "KRW",
        status: o.status,
        bookingRef: `BIFF${String(i + 1).padStart(4, "0")}`,
        discountCode: o.discountCode ?? null,
        checkedInCount: o.checkedIn,
        createdAt: new Date(o.date),
      },
    });
  }

  // ── Discount Codes ─────────────────────────────────────────────────────
  await prisma.discountCode.createMany({
    data: [
      { festivalId: festival.id, organizerId: organizer.id, code: "BIFFEARLY10", type: "percentage", value: 10, appliesTo: "tickets", maxUses: 500, currentUses: 87, expiryDate: new Date("2026-09-01"), status: "active" },
      { festivalId: festival.id, organizerId: organizer.id, code: "BIFFCREATOR15", type: "percentage", value: 15, appliesTo: "submissions", maxUses: 200, currentUses: 34, expiryDate: new Date("2026-07-31"), status: "active" },
      { festivalId: festival.id, organizerId: organizer.id, code: "PARTNERKOFIC", type: "fixed", value: 20000, appliesTo: "both", maxUses: 100, currentUses: 12, expiryDate: new Date("2026-10-01"), status: "active" },
      { festivalId: festival.id, organizerId: organizer.id, code: "LATEWAIVER2026", type: "percentage", value: 0, appliesTo: "submissions", maxUses: 50, currentUses: 6, expiryDate: new Date("2026-08-20"), status: "active", isDeadlineWaiver: true, extendDays: 10, appliesToDeadlineLabel: "Late Deadline" },
    ],
  });

  // ── Submissions & Reviews (so the public "Reviews & Ratings" section has real data) ──
  const featureCategory = await prisma.festivalCategory.findFirstOrThrow({ where: { festivalId: festival.id, name: "New Currents (Feature Film)" } });
  const shortCategory = await prisma.festivalCategory.findFirstOrThrow({ where: { festivalId: festival.id, name: "Short Film Showcase" } });
  const docCategory = await prisma.festivalCategory.findFirstOrThrow({ where: { festivalId: festival.id, name: "Wide Angle (Documentary)" } });
  const categoryById: Record<string, { name: string; fee: string }> = {
    [featureCategory.id]: { name: featureCategory.name, fee: featureCategory.standardFee ?? "60" },
    [shortCategory.id]: { name: shortCategory.name, fee: shortCategory.standardFee ?? "35" },
    [docCategory.id]: { name: docCategory.name, fee: docCategory.standardFee ?? "45" },
  };

  async function findOrCreateReviewer(name: string, email: string) {
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) return existingUser;
    const now = new Date();
    return prisma.user.create({
      data: { id: randomUUID(), name, email, emailVerified: true, role: "creator", creatorMembership: "free", hasOrganizerAccount: false, createdAt: now, updatedAt: now },
    });
  }

  type ReviewSeed = {
    project: string; runtime: string; reviewerName: string; reviewerEmail: string;
    categoryId: string;
    overall: number; quality: number; value: number; communication: number; hospitality: number; networking: number;
    text: string; visibility: "public" | "private" | "anonymous";
    response?: string; responseDate?: string; createdAt: string;
  };

  const reviewSeeds: ReviewSeed[] = [
    {
      project: "Tides of Haeundae", runtime: "104 min", reviewerName: "Hana Fujimori", reviewerEmail: "hana.fujimori@creator-demo.example",
      categoryId: featureCategory.id,
      overall: 5, quality: 5, value: 4, communication: 5, hospitality: 5, networking: 5,
      text: "New Currents was an incredible experience — the programming team gave thoughtful, specific feedback and the Haeundae Beach venue made premiere night unforgettable.",
      visibility: "public",
      response: "Thank you, Hana! Tides of Haeundae was a standout in this year's New Currents lineup — congratulations again on the selection.",
      responseDate: "2026-10-20",
      createdAt: "2026-10-18",
    },
    {
      project: "Concrete Lotus", runtime: "19 min", reviewerName: "Minh Tran", reviewerEmail: "minh.tran@creator-demo.example",
      categoryId: shortCategory.id,
      overall: 5, quality: 5, value: 5, communication: 4, hospitality: 5, networking: 4,
      text: "Fantastic short film showcase — great print quality requirements and a genuinely engaged audience. Industry market access was a huge bonus.",
      visibility: "public",
      createdAt: "2026-10-15",
    },
    {
      project: "The Weight of Rain", runtime: "88 min", reviewerName: "Beatriz Almeida", reviewerEmail: "beatriz.almeida@creator-demo.example",
      categoryId: docCategory.id,
      overall: 4, quality: 4, value: 3, communication: 4, hospitality: 4, networking: 5,
      text: "Strong documentary programming and excellent networking opportunities at the industry market. Entry fee felt a bit steep for a documentary of our budget size.",
      visibility: "public",
      response: "Appreciate the honest feedback, Beatriz — we're reviewing our Wide Angle fee tiers for the next edition.",
      responseDate: "2026-10-22",
      createdAt: "2026-10-14",
    },
    {
      project: "Neon Hanok", runtime: "97 min", reviewerName: "Daniel Osei", reviewerEmail: "daniel.osei@creator-demo.example",
      categoryId: featureCategory.id,
      overall: 5, quality: 5, value: 5, communication: 5, hospitality: 4, networking: 5,
      text: "Being an International Premiere at BIFF opened doors we didn't expect — distributors reached out within days of the screening.",
      visibility: "public",
      createdAt: "2026-10-12",
    },
    {
      project: "Salt Water Family", runtime: "16 min", reviewerName: "Priya Nair", reviewerEmail: "priya.nair@creator-demo.example",
      categoryId: shortCategory.id,
      overall: 3, quality: 4, value: 3, communication: 3, hospitality: 3, networking: 3,
      text: "Solid festival overall. Communication during the review period was a little slow, and we didn't hear back on screener status for weeks.",
      visibility: "anonymous",
      createdAt: "2026-10-10",
    },
  ];

  for (const r of reviewSeeds) {
    const reviewer = await findOrCreateReviewer(r.reviewerName, r.reviewerEmail);
    const projectSlug = `${r.project.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${reviewer.id.slice(0, 6)}`;
    const project = await prisma.project.upsert({
      where: { slug: projectSlug },
      update: { title: r.project, runtime: r.runtime },
      create: { slug: projectSlug, title: r.project, runtime: r.runtime, creatorId: reviewer.id },
    });

    const cat = categoryById[r.categoryId];
    const submission = await prisma.submission.create({
      data: {
        projectId: project.id,
        festivalId: festival.id,
        trackingCode: await allocateTrackingCode(prisma, festival.id),
        categoryId: r.categoryId,
        creatorId: reviewer.id,
        organizerId: organizer.id,
        submissionStatus: "In Consideration",
        selectionStatus: "Selected",
        totalPaid: cat.fee,
        currency: "KRW",
        deadlineLabel: "Regular Deadline",
        deadlineAt: new Date("2026-07-31"),
        submittedAt: new Date(r.createdAt),
        categoryFees: {
          create: [{ categoryName: cat.name, amount: cat.fee, sortOrder: 0 }],
        },
      },
    });

    await prisma.review.create({
      data: {
        submissionId: submission.id,
        creatorId: reviewer.id,
        festivalId: festival.id,
        overall: r.overall,
        categoryRatings: { quality: r.quality, value: r.value, communication: r.communication, hospitality: r.hospitality, networking: r.networking },
        text: r.text,
        visibility: r.visibility,
        response: r.response ?? null,
        responseDate: r.responseDate ? new Date(r.responseDate) : null,
        createdAt: new Date(r.createdAt),
      },
    });
  }

  console.log(`Seeded "${festival.name}" (slug: ${festival.slug}) for organizer ${organizer.email} with categories, deadlines, event dates, venues, staff, sponsors, news, social links, accreditations, gallery, attachments, judges, ticket types, ${ticketOrderData.length} ticket orders, discount codes, and ${reviewSeeds.length} reviews.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
