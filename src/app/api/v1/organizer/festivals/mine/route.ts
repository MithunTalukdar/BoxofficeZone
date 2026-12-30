import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizer, requireOrganizerAccess, toDateOrNull } from "@/lib/organizer-auth";
import { slugifyValue as slugify } from "@/lib/server/url-change-requests";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { resolveTrackingStart, resolveTrackingSuffix } from "@/lib/tracking-code";
import { getFestivalCreationQuota, festivalLimitMessage, isPublishedVisibility } from "@/lib/server/festival-limits";
import { checkFestivalDateOrder, dayOf } from "@/lib/festival-date-rules";
import { isBunnyConfigured } from "@/lib/bunny";
import { festivalFilters } from "@/lib/filters";
import { festivalSteps, venueSummary, verificationTarget, providers, setupIssues, streamProblem, webUrl } from "@/lib/festival-setup";
import { dataUrlBytes, VERIFICATION_MAX_FILE_BYTES } from "@/lib/verification-uploads";
import { randomUUID } from "node:crypto";

const FESTIVAL_INCLUDE = {
  categories: { orderBy: { sortOrder: "asc" as const }, include: { deadlinePrices: true } },
  deadlines: { orderBy: { sortOrder: "asc" as const } },
  eventDates: { orderBy: { sortOrder: "asc" as const } },
  venues: { orderBy: { sortOrder: "asc" as const } },
  organizers: { orderBy: { sortOrder: "asc" as const } },
  rules: { orderBy: { sortOrder: "asc" as const } },
  awards: { orderBy: { sortOrder: "asc" as const } },
  attachments: { orderBy: { sortOrder: "asc" as const } },
  gallery: { orderBy: { sortOrder: "asc" as const } },
  sponsors: { orderBy: { sortOrder: "asc" as const } },
  news: { orderBy: { sortOrder: "asc" as const } },
  socialLinks: true,
  accreditations: { orderBy: { sortOrder: "asc" as const } },
  venueVerification: true,
  accreditationVerification: { include: { proofs: { orderBy: { sortOrder: "asc" as const } } } },
};

const PRIVATE_HEADERS = { "Cache-Control": "private, no-store" };

export async function GET() {
  const { session, organizerId, permissions, isOwner, error } = await requireOrganizerAccess("festivals", "none");
  if (error) return error;

  const canFestivals = permissions.festivals !== "none";
  const canTicketing = permissions.ticketing !== "none";
  const canFinance = permissions.finance !== "none";
  if (!isOwner && !canFestivals && !canTicketing && !canFinance) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "You don't have permission to view this festival." } },
      { status: 403, headers: PRIVATE_HEADERS },
    );
  }

  if (!isOwner && !canFestivals) {
    const festival = await prisma.festival.findFirst({
      where: { organizerId },
      orderBy: { createdAt: "asc" },
      select: canTicketing
        ? {
            id: true,
            name: true,
            slug: true,
            isOnline: true,
            eventMode: true,
            currency: true,
            eventStartDate: true,
            eventDates: { orderBy: { sortOrder: "asc" as const }, select: { id: true, title: true, date: true, timingFrom: true, timingTo: true } },
            venues: { orderBy: { sortOrder: "asc" as const }, select: { id: true, name: true, assignedDates: true } },
          }
        : {
            id: true,
            name: true,
            slug: true,
            currency: true,
            eventStartDate: true,
          },
    });
    return NextResponse.json(
      { data: festival, access: { canManage: false, isOwner: false, minimal: true } },
      { headers: PRIVATE_HEADERS },
    );
  }

  const festival = await prisma.festival.findFirst({
    where: { organizerId },
    orderBy: { createdAt: "asc" },
    include: FESTIVAL_INCLUDE,
  });

  if (isOwner) {
    const draft = await prisma.festivalSetupDraft.findUnique({ where: { organizerId } });
    const form = festival && await prisma.submissionForm.findUnique({ where: {festivalId:festival.id} });
    return NextResponse.json(
      { data: festival, draft, customQuestions: form?.customQuestions ?? [], videoConfigured: isBunnyConfigured(),
        prefill: {email:session!.user.email, name:session!.user.name}, access: { canManage: true, isOwner, minimal: false } },
      { headers: PRIVATE_HEADERS },
    );
  }

  if (!festival) return NextResponse.json({ data:null, access:{canManage:false,isOwner:false} }, { headers:PRIVATE_HEADERS });
  // Non-owner team members with festivals access never receive category
  // passwords, verification proof documents, or unpermitted streaming links.
  const redacted = {
    ...festival,
    categories: festival.categories.map((cat) => {
      const hasPassword = !!cat.password;
      const safeCat = { ...cat };
      delete (safeCat as { password?: string | null }).password;
      return { ...safeCat, hasPassword };
    }),
    venueVerification: null,
    accreditationVerification: null,
    ...(permissions.screening === "none" ? { externalStreamLinks: [] } : {}),
  };

  return NextResponse.json(
    { data: redacted, access: { canManage: false, isOwner: false, minimal: false } },
    { headers: PRIVATE_HEADERS },
  );
}

// Per-deadline fee override. deadlineIndex is a position into this request's
// `deadlines` array. Any field left blank falls back to the category's own
// standard/premium/pro/studentFee for that deadline.
const categoryDeadlinePriceSchema = z.object({
  deadlineIndex: z.number().int(),
  standardFee: z.string().optional().default(""),
  premiumFee: z.string().optional().default(""),
  proFee: z.string().optional().default(""),
  studentFee: z.string().optional().default(""),
});

const categorySchema = z.object({
  // id of an existing FestivalCategory row. Lets organizers reorder categories
  // without one row's data being written over another's (submissions point at
  // the row id). Omitted = a new category.
  dbId: z.string().optional(),
  name: z.string().optional().default(""),
  description: z.string().optional().default(""),
  deadlineIndexes: z.array(z.number().int()).optional().default([]),
  standardFee: z.string().optional().default(""),
  premiumFee: z.string().optional().default(""),
  proFee: z.string().optional().default(""),
  studentFee: z.string().optional().default(""),
  deadlinePrices: z.array(categoryDeadlinePriceSchema).optional().default([]),
  completionDate: z.string().optional().default(""),
  projectOriginCity: z.string().optional().default(""),
  projectOriginCountry: z.string().optional().default(""),
  projectOriginState: z.string().optional().default(""),
  studentOnly: z.boolean().optional().default(false),
  password: z.string().optional().default(""),
  runtimeType: z.string().optional().default(""),
  runtimeValue: z.string().optional().default(""),
  runtimeMax: z.string().optional().default(""),
  projectTypes: z.array(z.string()).optional().default([]),
});

const deadlineSchema = z.object({
  // id of an existing FestivalDeadline row to update in place. Omitted (or an
  // id that no longer belongs to this festival) creates a new row instead.
  // Deadline ids must stay stable across saves so per-deadline category
  // prices (CategoryDeadlinePrice, keyed by deadlineId) keep pointing at the
  // right round instead of getting silently orphaned on every edit.
  id: z.string().optional(),
  title: z.string().optional().default(""),
  date: z.string().optional().default(""),
});

const eventDateSchema = z.object({
  dbId: z.string().optional(),
  endDate: z.string().optional(),
  title: z.string().optional().default(""),
  date: z.string().optional().default(""),
  timingFrom: z.string().optional().default(""),
  timingTo: z.string().optional().default(""),
  timezone: z.string().optional().default(""),
});

const venueSchema = z.object({
  dbId: z.string().optional(),
  city: z.string().max(120).optional(), region: z.string().max(120).optional(),
  country: z.string().max(120).optional(), postalCode: z.string().max(32).optional(),
  capacity: z.string().regex(/^$|^[1-9]\d{0,8}$/).optional(),
  name: z.string().optional().default(""),
  address: z.string().optional().default(""),
  mapUrl: z.string().optional().default(""),
  // Index into the `eventDates` array in this same request body — resolved
  // to that row's freshly-created id below, since two rows can share a
  // calendar date with different times and a bare date string can't tell
  // them apart.
  assignedDateIndexes: z.array(z.number().int()).optional().default([]),
});

const GALLERY_MAX_IMAGES = 20;

const staffSchema = z.object({
  name: z.string().optional().default(""),
  position: z.string().optional().default(""),
  // Optional avatar — an https URL or an inline base64 data: URI, same
  // convention as festivalLogo / sponsor logos. Empty = show initials.
  image: z.string().optional().default(""),
});

const ruleSchema = z.object({
  title: z.string().max(275).optional().default(""),
  description: z.string().optional().default(""),
});

const awardSchema = z.object({
  title: z.string().max(275).optional().default(""),
  description: z.string().optional().default(""),
  icon: z.string().optional().default(""),
});

const attachmentSchema = z.object({
  title: z.string().optional().default(""),
  url: z.string().optional().default(""),
  type: z.enum(["file", "link"]).optional().default("link"),
});

const accreditationSchema = z.object({
  type: z.string().min(1),
  title: z.string().optional().default(""),
  subtitle: z.string().optional().default(""),
  logo: z.string().optional().default(""),
});

const sponsorSchema = z.object({
  title: z.string().optional().default(""),
  logo: z.string().optional().default(""),
});

const newsSchema = z.object({
  newsName: z.string().optional().default(""),
  publisherName: z.string().optional().default(""),
  thumbnailUrl: z.string().optional().default(""),
  newsUrl: z.string().optional().default(""),
});

const version = z.object({
  festivalId:z.string().nullable(), baseVersion:z.number().int().nonnegative(), revision:z.string().nullable(),
});

const bodySchema = z.object({
  version: version.optional(),
  name: z.string().trim().min(1),
  shortDescription:z.string().max(280).optional(),
  promoVideo:z.string().max(2048).optional(),
  customQuestions:z.array(z.object({
    id:z.string().min(1), type:z.enum(["text","paragraph","yes_no","dropdown","checkbox"]),
    label:z.string(), options:z.array(z.string()), required:z.boolean(),
  })).optional(),
  // "City, Country". undefined = leave the saved value untouched.
  location: z.string().max(200).optional(),
  eventYearRunning: z.string().optional().default(""),
  eventMode: z.enum(["physical", "online", "manage_only"]).nullable().optional(),
  onlineAgreementAccepted: z.boolean().optional().default(false),
  streamingPlatform: z.enum(["builtin", "external"]).optional().default("builtin"),
  // dateIndexes are positions into this same request's `eventDates` array
  // (same convention as venueSchema.assignedDateIndexes below) — empty means
  // this link applies to every screening date.
  externalStreamLinks: z
    .array(z.object({
      provider:z.enum(providers).optional(), kind:z.enum(["live","recorded"]).optional(),
      url:z.string().trim().max(2048), starts:z.iso.datetime().optional(), expires:z.iso.datetime().optional(),
      instructions:z.string().max(500).optional(), dateIndexes:z.array(z.number().int().nonnegative()).optional().default([]),
    })).max(20)
    .optional()
    .default([]),
  eventSubTypes: z.array(z.string()).optional().default([]),
  about: z.string().optional().default(""),
  organizers: z.array(staffSchema).optional().default([]),
  awardsText: z.string().optional().default(""),
  awards: z.array(awardSchema).optional().default([]),
  accreditations: z.array(accreditationSchema).optional().default([]),
  rulesText: z.string().optional().default(""),
  rules: z.array(ruleSchema).optional().default([]),
  attachmentsLabel: z.string().optional().default(""),
  prospective: z
    .object({
      attendance: z.string().optional().default(""),
      submissions: z.string().optional().default(""),
      projectsSelected: z.string().optional().default(""),
      awardsPresented: z.string().optional().default(""),
      prizeAmount: z.string().optional().default(""),
      venues: z.string().optional().default(""),
    })
    .optional()
    .default({ attendance: "", submissions: "", projectsSelected: "", awardsPresented: "", prizeAmount: "", venues: "" }),
  attachments: z.array(attachmentSchema).max(5).optional().default([]),

  submissionOpenDate: z.string().optional().default(""),
  deadlines: z.array(deadlineSchema).max(10).optional().default([]),
  notificationDate: z.string().optional().default(""),
  eventDates: z.array(eventDateSchema).optional().default([]),
  timezone: z.string().optional().default(""),
  resultDate: z.string().optional().default(""),

  currency: z.string().optional().default("USD ($)"),
  categories: z.array(categorySchema).optional().default([]),

  contactPhone: z.string().optional().default(""),
  contactEmail: z.string().optional().default(""),
  contactWebsite: z.string().optional().default(""),
  contactAddress: z.string().optional().default(""),
  companyName: z.string().optional().default(""),
  companyRegistrationNumber: z.string().optional().default(""),
  // Who can see each contact field on the public festival page.
  contactVisibility: z
    .object({
      phone: z.enum(["public", "creator", "private"]).optional(),
      email: z.enum(["public", "creator", "private"]).optional(),
      website: z.enum(["public", "creator", "private"]).optional(),
      address: z.enum(["public", "creator", "private"]).optional(),
      company: z.enum(["public", "creator", "private"]).optional(),
      registration: z.enum(["public", "creator", "private"]).optional(),
    })
    .optional(),
  socialLinks: z.record(z.string(), z.string()).optional().default({}),
  venues: z.array(venueSchema).optional().default([]),

  trackingPrefix: z.string().optional().default(""),
  trackingStartNumber: z.string().optional().default(""),
  // No default: an older cached dashboard that never sends it must not wipe it.
  trackingSuffix: z.string().optional(),
  selectedGenres: z.array(z.string()).optional().default([]),
  // Optional so an older client that doesn't send it never clears the saved selection.
  selectedCategories: z.array(z.string()).optional(),
  settings: z
    .object({
      acceptSubmissions: z.boolean(),
      showEntryFees: z.boolean(),
      allowMultipleSubmissions: z.boolean(),
      requireScreenerLink: z.boolean(),
      autoConfirm: z.boolean(),
      publicResults: z.boolean(),
    })
    // The dashboard no longer shows these toggles (they are always on, screener
    // link not required), so it doesn't send them. Only write them if an older
    // cached page still does; otherwise new festivals take the column defaults
    // and existing rows (incl. an admin's changes, publicResults) are untouched.
    .optional(),

  festivalLogo: z.string().optional().default(""),
  coverImage: z.string().optional().default(""),
  galleryImages: z.array(z.string()).optional().default([]),
  // Indexes (into galleryImages) the organizer picked to show first on the
  // public page — at most 4. Empty = none picked, the first 4 are shown.
  galleryFeatured: z.array(z.number().int().min(0)).max(4).optional().default([]),
  sponsors: z.array(sponsorSchema).optional().default([]),
  news: z.array(newsSchema).optional().default([]),

  festivalUrl: z.string().optional().default(""),
  visibility: z.enum(["public", "private", "unlisted", "draft", "creator"]).optional().default("draft"),
  // Admin-only now (Admin > Festivals > Edit). No defaults, and never written by
  // this route, so an organizer save can't reset what an admin set. New
  // festivals take the column defaults (both off).
});

// Assigns the festival's URL from its name (or an explicit override), appending
// a random few-digit suffix if that slug is already taken by another festival —
// once assigned this is permanent (see the `existing?.slug` guard below), so an
// organizer wanting a different URL later has to request the change instead.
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

function problem(message: string, code="VALIDATION_ERROR", status=400) {
  return NextResponse.json({error:{code,message}}, {status,headers:PRIVATE_HEADERS});
}
const conflict = () => problem("Another edit was saved. Reload to review the latest version.", "STALE_EDIT", 409);
class StaleEdit extends Error {}
class LinkedRow extends Error {}

function typeLimit(plan: string | null | undefined) {
  return plan === "premium" ? Infinity : plan === "pro" ? 3 : 1;
}

// A private working copy can have incomplete dates and links. It can never
// change a listing, consume a slot, enqueue review or advance change counters.
const draftSchema = version.extend({
  step:z.enum(festivalSteps.map(([id])=>id)),
  fields:z.object({
    festivalName:z.string(), eventMode:z.enum(["online","physical","manage_only"]),
    eventSubTypes:z.array(z.string().max(150)), eventDates:z.array(z.object({id:z.number()}).passthrough()),
  }).catchall(z.json()),
});
export async function PATCH(req: Request) {
  const { session, error } = await requireOrganizer();
  if (error) return error;
  const organizerId = session!.user.id;
  const parsed = draftSchema.safeParse(await req.json().catch(()=>null));
  if (!parsed.success) return problem("Could not read the working copy.");
  const { revision,baseVersion,festivalId,step,fields }=parsed.data;
  if (new Set(fields.eventSubTypes).size > typeLimit(session!.user.organizerMembership)) return problem("Remove extra event types for this plan.","EVENT_TYPE_LIMIT_REACHED",403);
  delete fields.inactive;
  if (fields.eventMode !== "online") {
    delete fields.streamingPlatform;
    delete fields.onlineAgreed;
  }
  if (fields.streamingPlatform !== "external") delete fields.externalStreamLinks;
  if (fields.eventMode !== "physical") delete fields.venues;
  return prisma.$transaction(async tx=>{
    await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${organizerId} FOR UPDATE`;
    const current = await tx.festival.findFirst({where:{ organizerId },orderBy:{createdAt:"asc"},select:{id:true,eventMode:true,publishedAt:true,setupRevision:true}});
    const last = await tx.festivalSetupDraft.findUnique({where:{organizerId},select:{revision:true,fields:true}});
    if ((current?.id ?? null)!==festivalId || (current?.setupRevision ?? 0)!==baseVersion || (last?.revision ?? null)!==revision) return conflict();
    if (current?.publishedAt && current.eventMode!==fields.eventMode) return problem("Published formats are locked.","EVENT_MODE_LOCKED");
    // Keep previous private inputs across format switches. Neither the client
    // nor the publication endpoint supplies inactive fields.
    const prior=(last?.fields??{}) as Record<string,unknown>;
    const previous={...(prior.inactive as Record<string,unknown>), ...prior};
    const inactive=Object.fromEntries(["venues","streamingPlatform","onlineAgreed","externalStreamLinks"]
      .filter(key=>!(key in fields) && key in previous).map(key=>[key,previous[key]]));
    const data={festivalId, baseVersion, step, revision:randomUUID(), fields:JSON.parse(JSON.stringify({...fields,inactive}))};
    await tx.festivalSetupDraft.upsert({where:{organizerId},create:{organizerId,...data},update:data});
    return NextResponse.json({revision:data.revision},{headers:PRIVATE_HEADERS});
  });
}

export async function PUT(request: Request) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Check " + parsed.error.issues[0].path.join(" ") + " and try again.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;

  // A festival gallery holds up to 20 images.
  if (b.galleryImages.length > GALLERY_MAX_IMAGES) {
    return NextResponse.json(
      { error: { code: "GALLERY_LIMIT", message: `Your gallery can hold up to ${GALLERY_MAX_IMAGES} images — you have ${b.galleryImages.length}. Remove some and save again.` } },
      { status: 400 },
    );
  }

  // Standard (free) plan organizers can host Physical or Online events but
  // can't charge entry fees or list their festival publicly — enforced
  // server-side so the client-side lock can't be bypassed by calling the API
  // directly.
  const membership = session!.user.organizerMembership;
  const isStandardPlan = !membership || membership === "free";
  const offeredEventTypes = new Set((await prisma.eventType.findMany({ select: { name:true } })).map(t=>t.name));
  if (!offeredEventTypes.size) festivalFilters.EVENT_TYPES.filter(t=>t!=="All").forEach(t=>offeredEventTypes.add(t));
  const eventSubTypes = [...new Set(b.eventSubTypes)];
  if (eventSubTypes.some(t=>!offeredEventTypes.has(t))) return problem("Choose an available event type.","INVALID_EVENT_TYPE");
  const eventTypeLimit = typeLimit(membership);
  if (eventSubTypes.length > eventTypeLimit) {
    const planLabel = membership === "pro" ? "Pro" : "Standard";
    return NextResponse.json(
      {
        error: {
          code: "EVENT_TYPE_LIMIT_REACHED",
          message: `Your ${planLabel} plan allows up to ${eventTypeLimit} event type${eventTypeLimit === 1 ? "" : "s"}. Remove extra selections or upgrade your plan.`,
        },
      },
      { status: 403 },
    );
  }
  // Manage Only festivals are unlisted by design — no public listing, reachable only by direct link.
  // Standard plan organizers may choose Private, Draft, or Unlisted, but not Public or Creator Profile.
  const STANDARD_PLAN_ALLOWED_VISIBILITY = ["private", "draft", "unlisted"];

  // Must match the GET handler's ordering exactly — without it, an organizer
  // with more than one festival row could have edits land on a different
  // festival than the one the dashboard just loaded and displayed.
  const existing = await prisma.festival.findFirst({
    where: { organizerId: session!.user.id },
    orderBy: { createdAt: "asc" },
    include: {
      deadlines: { orderBy: { sortOrder: "asc" } },
      eventDates: { orderBy: { sortOrder: "asc" }, include:{_count:{select:{screeningPlaylistSchedules:true}}} },
      venues:{orderBy:{sortOrder:"asc"},include:{_count:{select:{ticketVenueDates:true,ticketOrders:true}}}},
      venueVerification:true,
    },
  });

  // Per-year festival cap by plan (admin-configurable). The slot is spent when
  // an edition is *published* — visibility set to public, unlisted or creator —
  // not when its row is first saved, so drafting (or abandoning a draft) is
  // free. An edition that has already been published keeps its slot for the
  // rest of its life, so later edits never re-check the quota; archiving clears
  // publishedAt, and the next edition spends a fresh slot when it goes live.
  if (isStandardPlan && b.eventMode!=="manage_only" && !STANDARD_PLAN_ALLOWED_VISIBILITY.includes(b.visibility) && b.visibility!==existing?.visibility) {
    return problem("Your plan supports Draft, Private or Unlisted visibility.","VISIBILITY_LIMIT",403);
  }
  const effectiveVisibility = b.eventMode==="manage_only" ? "unlisted" : b.visibility;
  const publishesNow = isPublishedVisibility(effectiveVisibility);
  const alreadyPublished = existing?.publishedAt != null;

  // Once an edition has gone live at least once, Physical/Online/Manage Only
  // can't be switched — it changes what the whole festival needs
  // (verification, venues vs. streaming links, ticket date/time shape) in
  // ways that shouldn't happen silently once buyers/creators are relying on
  // it. Mirrors the client-side lock in OrgManageFestivalsPanel.tsx; this is
  // the real enforcement, since the client lock alone can be bypassed by
  // calling this endpoint directly.
  if (alreadyPublished && existing && b.eventMode !== existing.eventMode) {
    return NextResponse.json(
      {
        error: {
          code: "EVENT_MODE_LOCKED",
          message: "Once your festival is live, its event mode (Physical / Online / Manage Only) can't be changed here. Open a support ticket and an admin will make the change.",
        },
      },
      { status: 400 },
    );
  }

  b.eventMode ??= "physical";
  if (b.eventMode === "manage_only" && existing?.eventMode !== "manage_only") return problem("Choose Physical or Online.");
  if (b.eventMode !== "physical") b.venues = [];
  if (b.eventMode !== "online") b.streamingPlatform="builtin";
  if (b.streamingPlatform !== "external") b.externalStreamLinks=[];
  const storedLinks=Array.isArray(existing?.externalStreamLinks) ? existing.externalStreamLinks : [];
  if (b.externalStreamLinks.some((l,i)=>{
    const old=storedLinks[i];
    const unchangedLegacy=alreadyPublished && old && typeof old==="object" && !Array.isArray(old) &&
      !old.starts && !old.expires && !l.starts && !l.expires && old.url===l.url && !l.provider &&
      JSON.stringify(old.dateIndexes??[])===JSON.stringify(l.dateIndexes);
    return (!unchangedLegacy && streamProblem(l)) || l.dateIndexes.some(n=>!b.eventDates[n]);
  })) return problem("Check the streaming link, access window and assigned sessions.","INVALID_STREAM");
  if (b.attachments.some(a=>a.type==="link" ? !webUrl(a.url) : !/^data:[^,]+;base64,/.test(a.url) || dataUrlBytes(a.url)>VERIFICATION_MAX_FILE_BYTES)) return problem("Use a valid document link or file up to 1 MB.");
  if (b.promoVideo && !webUrl(b.promoVideo,true)) return problem("Use an HTTPS promotional video URL.");
  if (b.venues.some(v=>v.mapUrl&&!webUrl(v.mapUrl)) || (b.contactWebsite && !webUrl(b.contactWebsite)) || Object.values(b.socialLinks).some(v=>v&&!webUrl(v))) return problem("Check your website, social and location URLs.");
  const verification = existing?.venueVerification;
  const targetMatches=verification && verificationTarget(verification.eventMode,verification.venueNameAddress,verification.streamingPlatform,verification.platformLinks)===
    verificationTarget(b.eventMode,venueSummary(b.venues),b.streamingPlatform,b.externalStreamLinks);
  const verified = !!targetMatches && verification?.status==="approved";
  const goingLive = publishesNow && (!existing || !isPublishedVisibility(existing.visibility));
  if (goingLive && b.eventMode!=="manage_only" && !verified) return problem("Keep this edition in Draft or Private until event verification is approved.","VERIFICATION_REQUIRED",403);
  if (publishesNow && ["public","creator"].includes(effectiveVisibility) && existing?.visibility!==effectiveVisibility) {
    const profile = await prisma.organizerProfile.findUnique({where:{userId:session!.user.id},select:{isVerified:true}});
    if (!profile?.isVerified) return problem("Verify the organizer account before changing visibility.","ORGANIZER_VERIFICATION_REQUIRED",403);
  }
  if (goingLive) {
    const hosted = b.eventMode==="online" && b.streamingPlatform==="builtin" && isBunnyConfigured() && !!await prisma.organizerStreamingPlan.findUnique({where:{organizerId:session!.user.id}});
    const [issue] = setupIssues(b,{verified,hosted,votingStart:existing?.votingStartAt,votingEnd:existing?.votingEndAt,acceptsSubmissions:b.settings?.acceptSubmissions ?? existing?.acceptSubmissions ?? true});
    if (issue) return problem(issue.message,"SETUP_INCOMPLETE");
  }
  // Submission Open Date is mandatory for a published festival (drafts and
  // private festivals can still be saved half-filled).
  if (publishesNow && !b.submissionOpenDate?.trim()) {
    return NextResponse.json(
      { error: { code: "OPEN_DATE_REQUIRED", message: "Please set a Submission Open Date (Dates & Deadlines) before publishing your festival." } },
      { status: 400 },
    );
  }

  // The last deadline is the Last / Final Deadline — its title and date are
  // mandatory for a published festival.
  const finalDeadline = b.deadlines[b.deadlines.length - 1];
  if (publishesNow && (!finalDeadline?.title?.trim() || !finalDeadline?.date)) {
    return NextResponse.json(
      { error: { code: "FINAL_DEADLINE_REQUIRED", message: "Please give your Last / Final Deadline a title and date (Dates & Deadlines) before publishing your festival." } },
      { status: 400 },
    );
  }

  // Notification Date and Result Date are mandatory for a published festival.
  if (publishesNow && !b.notificationDate?.trim()) {
    return NextResponse.json(
      { error: { code: "NOTIFICATION_DATE_REQUIRED", message: "Please set a Notification Date (Dates & Deadlines) before publishing your festival." } },
      { status: 400 },
    );
  }
  if (publishesNow && !b.resultDate?.trim()) {
    return NextResponse.json(
      { error: { code: "RESULT_DATE_REQUIRED", message: "Please set a Result Date (Dates & Deadlines) before publishing your festival." } },
      { status: 400 },
    );
  }

  // The Last / Final Deadline (the last entry) is always selected in every
  // category, and its Standard / Premium / Pro prices are mandatory for a
  // published festival on a paid plan (Student stays optional). A price can
  // come from the final deadline's own rate or the category's default fee.
  const finalDeadlineIdx = b.deadlines.length - 1;
  const finalHasContent = finalDeadlineIdx >= 0 && !!(b.deadlines[finalDeadlineIdx].title?.trim() || b.deadlines[finalDeadlineIdx].date);
  if (publishesNow && !isStandardPlan && finalHasContent) {
    for (const c of b.categories) {
      if (!c.name.trim()) continue;
      const own = c.deadlinePrices.find((p) => p.deadlineIndex === finalDeadlineIdx);
      const missing = (["standardFee", "premiumFee", "proFee"] as const).filter((k) => !(own?.[k] ?? "").trim() && !c[k].trim());
      if (missing.length) {
        return NextResponse.json(
          { error: { code: "FINAL_DEADLINE_PRICES_REQUIRED", message: `Please enter the Standard, Premium and Pro prices for the Last / Final Deadline in "${c.name}" (Categories & Fees) before publishing your festival.` } },
          { status: 400 },
        );
      }
    }
  }

  if (publishesNow && !alreadyPublished) {
    const quota = await getFestivalCreationQuota(prisma, session!.user.id, membership);
    if (!quota.canStart) {
      return NextResponse.json(
        { error: { code: "FESTIVAL_LIMIT_REACHED", message: festivalLimitMessage(quota) } },
        { status: 403 },
      );
    }
  }

  // approvalStatus is fully server-controlled — organizers can never set it
  // directly. Approval is a one-time gate: once a festival has been approved,
  // routine edits (ticket changes, content updates, etc.) no longer send it
  // back to admin review — only a festival that was never approved (still
  // pending, or rejected) needs to go through review again on every edit.
  // Dropping to draft/private/creator leaves the existing approvalStatus
  // alone so a previously-approved festival doesn't lose its status just
  // because it was temporarily unpublished.
  const isGated = effectiveVisibility === "public" || effectiveVisibility === "unlisted";
  const wasAlreadyApproved = existing?.approvalStatus === "approved";
  const wasAlreadyPending = existing?.approvalStatus === "pending";

  // Dates must run in order: open <= deadlines <= last/final deadline <= notification <= event dates
  // & voting dates <= result date. (The voting window is set by the admin, so take it from what's saved.)
  // Only checked when this save actually changes a date, so an unrelated edit to a festival whose saved
  // dates pre-date this rule isn't blocked by dates the organizer didn't touch.
  const sameDay = (a: Date | string | null | undefined, c: Date | string | null | undefined) => dayOf(a) === dayOf(c);
  const datesChanged =
    !existing ||
    !sameDay(existing.openDate, b.submissionOpenDate) ||
    !sameDay(existing.notificationDate, b.notificationDate) ||
    !sameDay(existing.resultPublishDate, b.resultDate) ||
    existing.deadlines.length !== b.deadlines.length ||
    existing.deadlines.some((d, i) => !sameDay(d.date, b.deadlines[i]?.date)) ||
    existing.eventDates.length !== b.eventDates.length ||
    existing.eventDates.some((e, i) => !sameDay(e.date, b.eventDates[i]?.date) || !sameDay(e.endDate,b.eventDates[i]?.endDate));
  const dateOrderProblem = !datesChanged && !goingLive ? null : checkFestivalDateOrder({
    openDate: b.submissionOpenDate,
    deadlines: b.deadlines,
    notificationDate: b.notificationDate,
    eventDates: b.eventDates.flatMap(ed=>[ed.date,ed.endDate]),
    votingStart: existing?.votingStartAt,
    votingEnd: existing?.votingEndAt,
    resultDate: b.resultDate,
  });
  if (dateOrderProblem) {
    return NextResponse.json({ error: { code: "DATE_ORDER_INVALID", message: dateOrderProblem } }, { status: 400 });
  }

  // Once a festival has gone live (been approved) at least once, its Dates &
  // Deadlines section — submission open date, each round's deadline,
  // notification date, event date(s), result date — is locked down for
  // *existing* dates: they can only move later (never earlier, never be
  // cleared), and only across two separate saves total. After that, only an
  // admin can change them (via a support ticket) — real submissions,
  // judges, and ticket buyers may already be relying on the published
  // schedule.
  //
  // Brand-new deadline/event-date rows (beyond what was already saved) are
  // exempt from that quota — they're pure additions, not edits — but each
  // one must land later than every already-saved date in its section, so an
  // organizer can't use "add" as a backdoor to insert an earlier deadline.
  const DATE_CHANGE_LIMIT = 2;
  let dateChangesUsedNext = existing?.dateChangesUsed ?? 0;
  if ((alreadyPublished || wasAlreadyApproved) && existing) {
    // These fields are edited and displayed as calendar dates only (no
    // time-of-day picker), so comparisons must be done at day granularity.
    // Older rows can carry a non-midnight time-of-day (e.g. from when they
    // were created), and a resubmitted "YYYY-MM-DD" always parses to
    // midnight UTC — comparing raw timestamps would then flag an unedited
    // date as a "decrease" just because midnight is earlier in the day than
    // whatever time-of-day got baked into the stored value.
    const timeOf = (d: Date | null | undefined) => {
      if (!d) return null;
      return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    };

    const existingPairs: { oldTime: number | null; newTime: number | null }[] = [
      { oldTime: timeOf(existing.openDate), newTime: timeOf(toDateOrNull(b.submissionOpenDate)) },
      { oldTime: timeOf(existing.notificationDate), newTime: timeOf(toDateOrNull(b.notificationDate)) },
      { oldTime: timeOf(existing.resultPublishDate), newTime: timeOf(toDateOrNull(b.resultDate)) },
    ];
    for (let i = 0; i < existing.deadlines.length; i++) {
      existingPairs.push({ oldTime: timeOf(existing.deadlines[i].date), newTime: timeOf(toDateOrNull(b.deadlines[i]?.date)) });
    }
    for (let i = 0; i < existing.eventDates.length; i++) {
      existingPairs.push({ oldTime: timeOf(existing.eventDates[i].date), newTime: timeOf(toDateOrNull(b.eventDates[i]?.date)) });
      existingPairs.push({oldTime:timeOf(existing.eventDates[i].endDate ?? existing.eventDates[i].date),newTime:timeOf(toDateOrNull(b.eventDates[i]?.endDate || b.eventDates[i]?.date))});
    }

    const hasDecrease = existingPairs.some((p) => p.oldTime != null && (p.newTime == null || p.newTime < p.oldTime));
    // Filling in a date that was empty (e.g. the now-mandatory Submission Open
    // Date) isn't moving an existing one, so it doesn't use up a change.
    const hasChange = existingPairs.some((p) => p.oldTime != null && p.oldTime !== p.newTime);

    if (hasDecrease) {
      return NextResponse.json(
        {
          error: {
            code: "DATE_DECREASE_NOT_ALLOWED",
            message: "Once your festival is live, existing dates and deadlines can only be moved later — not earlier, and not removed. To move a date earlier, open a support ticket and an admin will make the change.",
          },
        },
        { status: 400 },
      );
    }
    if (hasChange) {
      if (existing.dateChangesUsed >= DATE_CHANGE_LIMIT) {
        return NextResponse.json(
          {
            error: {
              code: "DATE_CHANGE_LIMIT_REACHED",
              message: "You've used both date changes allowed after going live. Open a support ticket to request further changes to your existing dates and deadlines.",
            },
          },
          { status: 400 },
        );
      }
      dateChangesUsedNext = existing.dateChangesUsed + 1;
    }

    // New rows (added beyond the saved count) — unrestricted by the quota,
    // but must each be later than every already-saved date in that section.
    const maxOldDeadlineTime = existing.deadlines.reduce((max, d) => Math.max(max, timeOf(d.date) ?? -Infinity), -Infinity);
    for (let i = existing.deadlines.length; i < b.deadlines.length; i++) {
      const t = timeOf(toDateOrNull(b.deadlines[i]?.date));
      if (t != null && t < maxOldDeadlineTime) {
        return NextResponse.json(
          {
            error: {
              code: "DATE_MUST_BE_LATER",
              message: "A new deadline must be later than your existing deadlines.",
            },
          },
          { status: 400 },
        );
      }
    }
    const maxOldEventDateTime = existing.eventDates.reduce((max, d) => Math.max(max, timeOf(d.date) ?? -Infinity), -Infinity);
    for (let i = existing.eventDates.length; i < b.eventDates.length; i++) {
      const t = timeOf(toDateOrNull(b.eventDates[i]?.date));
      if (t != null && t < maxOldEventDateTime) {
        return NextResponse.json(
          {
            error: {
              code: "DATE_MUST_BE_LATER",
              message: "A new event date must be later than your existing event date(s).",
            },
          },
          { status: 400 },
        );
      }
    }
  }

  // Same lock as above, but for event-date timings (timingFrom/timingTo) —
  // tracked with its own separate two-change quota (timeChangesUsed) so
  // using up the date quota doesn't eat into the time quota or vice versa.
  // "HH:MM" strings compare correctly as plain strings. Only existing rows
  // are gated; a brand-new row's times are unrestricted, same as its date.
  const TIME_CHANGE_LIMIT = 2;
  let timeChangesUsedNext = existing?.timeChangesUsed ?? 0;
  if ((alreadyPublished || wasAlreadyApproved) && existing) {
    const existingTimePairs: { oldTime: string | null; newTime: string | null }[] = [];
    for (let i = 0; i < existing.eventDates.length; i++) {
      const oldRow = existing.eventDates[i];
      const newRow = b.eventDates[i];
      if (oldRow.timezone && newRow?.timezone !== oldRow.timezone) return problem("Contact support to change a published session’s time zone.","TIMEZONE_LOCKED");
      existingTimePairs.push({ oldTime: oldRow.timingFrom || null, newTime: newRow?.timingFrom || null });
      existingTimePairs.push({ oldTime: oldRow.timingTo || null, newTime: newRow?.timingTo || null });
    }

    const hasTimeDecrease = existingTimePairs.some((p) => p.oldTime != null && (p.newTime == null || p.newTime < p.oldTime));
    const hasTimeChange = existingTimePairs.some((p) => p.oldTime !== p.newTime);

    if (hasTimeDecrease) {
      return NextResponse.json(
        {
          error: {
            code: "TIME_DECREASE_NOT_ALLOWED",
            message: "Once your festival is live, existing event times can only be moved later — not earlier, and not removed. To move a time earlier, open a support ticket and an admin will make the change.",
          },
        },
        { status: 400 },
      );
    }
    if (hasTimeChange) {
      if (existing.timeChangesUsed >= TIME_CHANGE_LIMIT) {
        return NextResponse.json(
          {
            error: {
              code: "TIME_CHANGE_LIMIT_REACHED",
              message: "You've used both time changes allowed after going live. Open a support ticket to request further changes to your event times.",
            },
          },
          { status: 400 },
        );
      }
      timeChangesUsedNext = existing.timeChangesUsed + 1;
    }
  }

  // The URL is only ever set here at creation time. Every edit after that —
  // free first change or admin-approved request — goes through
  // /api/v1/organizer/festivals/url-change-request (see
  // src/lib/server/url-change-requests.ts), never through this save-everything
  // PUT, so a slug change can't get silently bundled into (or dropped from) an
  // unrelated form save.
  const requestedSlug = b.festivalUrl ? slugify(b.festivalUrl) : "";
  const slug = existing ? existing.slug : await generateUniqueSlug(requestedSlug || slugify(b.name));

  // Raising the starting number moves the sequence up for submissions from
  // here on. Lowering it can't rewind the counter — those codes are already
  // out in the world on invoices and emails, and reissuing one would collide
  // with the (festivalId, trackingCode) unique index.
  const trackingStart = resolveTrackingStart(Number(b.trackingStartNumber) || null);
  const nextTrackingNumber = Math.max(trackingStart, existing?.trackingNextNumber ?? trackingStart);

  const sessionDays = b.eventDates.flatMap(d=>[d.date,d.endDate]).filter((v):v is string=>!!v).sort();
  const scalarData = {
    setupRevision:(existing?.setupRevision ?? 0)+1,
    shortDescription:b.shortDescription,
    promoVideo:b.promoVideo,
    name: b.name,
    slug,
    description: b.about,
    ...(b.location !== undefined ? { location: b.location.trim() || null } : {}),
    yearsRunning: Number(b.eventYearRunning) || 0,
    isOnline: b.eventMode === "online",
    eventMode: b.eventMode ?? "physical",
    ...(!alreadyPublished && !targetMatches && verification ? {isVerified:false} : {}),
    onlineAgreementAccepted: b.eventMode === "online" && b.onlineAgreementAccepted,
    streamingPlatform: b.streamingPlatform,
    externalStreamLinks:b.externalStreamLinks,
    // Event types per plan: Standard 1, Pro up to 3, Premium unlimited.
    eventTypes: eventSubTypes,
    awardsDescription: b.awardsText,
    rulesDescription: b.rulesText,
    attachmentsLabel: b.attachmentsLabel || null,
    prospectiveAttendance: b.prospective.attendance || null,
    prospectiveSubmissions: b.prospective.submissions || null,
    prospectiveProjectsSelected: b.prospective.projectsSelected || null,
    prospectiveAwardsPresented: b.prospective.awardsPresented || null,
    prospectivePrizeAmount: b.prospective.prizeAmount || null,
    prospectiveVenues: b.prospective.venues || null,
    // isAccredited is intentionally NOT set here — selecting accreditation
    // checkboxes only records which badges are being *claimed*; the badge only
    // goes live once an admin approves the FestivalAccreditationVerification
    // submission (POST /api/v1/organizer/festivals/accreditation-verification).
    openDate: toDateOrNull(b.submissionOpenDate),
    // Deadline rounds are entered chronologically ascending (enforced above
    // — a new round must be later than every existing one) and never
    // reordered, so the LAST entry is the final/closing round — same
    // last-entry convention as eventEndDate below. Previously read
    // deadlines[0] (the first/earliest round, e.g. Early Bird), which
    // closed a multi-round festival's badges/gates right after its first
    // round instead of its actual final one.
    submissionCloseDate: toDateOrNull(b.deadlines[b.deadlines.length - 1]?.date),
    notificationDate: toDateOrNull(b.notificationDate),
    resultPublishDate: toDateOrNull(b.resultDate),
    eventStartDate: toDateOrNull(sessionDays[0]),
    eventEndDate: toDateOrNull(sessionDays.at(-1)),
    dateChangesUsed: dateChangesUsedNext,
    timeChangesUsed: timeChangesUsedNext,
    fromTime: b.eventDates[0]?.timingFrom || null,
    toTime: b.eventDates[0]?.timingTo || null,
    timezone: b.eventDates[0]?.timezone || b.timezone || null,
    currency: b.currency,
    phone: b.contactPhone || null,
    email: b.contactEmail || null,
    website: b.contactWebsite || null,
    address: b.contactAddress || null,
    companyName: b.companyName || null,
    companyRegistrationNumber: b.companyRegistrationNumber || null,
    // Only touch a visibility column when the client sent it, so an older
    // cached dashboard page can't reset the organizer's choices.
    ...(b.contactVisibility?.phone ? { phoneVisibility: b.contactVisibility.phone } : {}),
    ...(b.contactVisibility?.email ? { emailVisibility: b.contactVisibility.email } : {}),
    ...(b.contactVisibility?.website ? { websiteVisibility: b.contactVisibility.website } : {}),
    ...(b.contactVisibility?.address ? { addressVisibility: b.contactVisibility.address } : {}),
    ...(b.contactVisibility?.company ? { companyVisibility: b.contactVisibility.company } : {}),
    ...(b.contactVisibility?.registration ? { registrationVisibility: b.contactVisibility.registration } : {}),
    trackingPrefix: b.trackingPrefix || null,
    ...(b.trackingSuffix !== undefined ? { trackingSuffix: resolveTrackingSuffix(b.trackingSuffix) || null } : {}),
    trackingStartNumber: trackingStart,
    trackingNextNumber: nextTrackingNumber,
    tags: b.selectedGenres,
    ...(b.selectedCategories !== undefined ? { eventCategories: b.selectedCategories } : {}),
    ...(b.settings ? {
      acceptSubmissions: b.settings.acceptSubmissions,
      showEntryFees: b.settings.showEntryFees,
      allowMultipleSubmissions: b.settings.allowMultipleSubmissions,
      requireScreenerLink: b.settings.requireScreenerLink,
      autoConfirm: b.settings.autoConfirm,
      publicResults: b.settings.publicResults,
    } : {}),
    logo: b.festivalLogo || null,
    coverImage: b.coverImage || null,
    visibility: effectiveVisibility,
    // Stamped the first time this edition goes live and never rewritten after
    // that — see the quota gate above and src/lib/server/festival-limits.ts.
    publishedAt: alreadyPublished ? existing!.publishedAt : publishesNow ? new Date() : null,
    approvalStatus: isGated ? (wasAlreadyApproved ? "approved" : "pending") : existing?.approvalStatus ?? "pending",
    rejectionReason: isGated && !wasAlreadyPending && !wasAlreadyApproved ? null : existing?.rejectionReason ?? null,
    organizerId: session!.user.id,
  };

  const reqMeta = requestMeta(await headers());

  class FestivalLimitError extends Error {
    constructor(message: string) {
      super(message);
    }
  }

  let festivalId: string;
  try {
    festivalId = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${session!.user.id} FOR UPDATE`;
      const latest = await tx.festival.findFirst({where:{organizerId:session!.user.id},orderBy:{createdAt:"asc"},select:{id:true,setupRevision:true,updatedAt:true,venueVerification:{select:{updatedAt:true}}}});
      const working = await tx.festivalSetupDraft.findUnique({where:{organizerId:session!.user.id},select:{revision:true}});
      if (latest?.id!==existing?.id || latest?.updatedAt.getTime()!==existing?.updatedAt.getTime() ||
          latest?.venueVerification?.updatedAt.getTime()!==verification?.updatedAt.getTime() ||
          (working?.revision ?? null)!==(b.version?.revision ?? null) ||
          (b.version && (b.version.festivalId!==(latest?.id??null) || b.version.baseVersion!==(latest?.setupRevision??0)))) throw new StaleEdit();
      if (publishesNow && !alreadyPublished) {
        const fresh = existing
          ? await tx.festival.findUnique({ where: { id: existing.id }, select: { publishedAt: true } })
          : null;
        if (!fresh?.publishedAt) {
          const lockedQuota = await getFestivalCreationQuota(tx, session!.user.id, membership);
          if (!lockedQuota.canStart) {
            throw new FestivalLimitError(festivalLimitMessage(lockedQuota));
          }
        }
      }
      const festival = existing
        ? await tx.festival.update({ where: { id: existing.id }, data: scalarData })
        : await tx.festival.create({ data: scalarData });

    await logActivity(tx, {
      action: existing ? "festival.update" : "festival.create",
      actor: { id: session!.user.id, role: "organizer", name: session!.user.name, email: session!.user.email },
      entityType: "Festival",
      entityId: festival.id,
      summary: `${session!.user.name} ${existing ? "updated" : "created"} festival "${festival.name}".`,
      metadata: { slug, visibility: effectiveVisibility, approvalStatus: scalarData.approvalStatus, dateChangesUsed: dateChangesUsedNext, timeChangesUsed: timeChangesUsedNext },
      request: reqMeta,
    });

    if (working) await tx.festivalSetupDraft.delete({where:{organizerId:session!.user.id}});
    if (b.customQuestions) {
      const customQuestions = b.customQuestions;
      await tx.submissionForm.upsert({where:{festivalId:festival.id},create:{festivalId:festival.id,customQuestions},update:{customQuestions}});
    }
    await Promise.all([
      tx.festivalOrganizer.deleteMany({ where: { festivalId: festival.id } }),
      tx.festivalRule.deleteMany({ where: { festivalId: festival.id } }),
      tx.festivalAward.deleteMany({ where: { festivalId: festival.id } }),
      tx.festivalAttachment.deleteMany({ where: { festivalId: festival.id } }),
      tx.festivalGallery.deleteMany({ where: { festivalId: festival.id } }),
      tx.festivalSponsor.deleteMany({ where: { festivalId: festival.id } }),
      tx.festivalNews.deleteMany({ where: { festivalId: festival.id } }),
      tx.festivalSocialLink.deleteMany({ where: { festivalId: festival.id } }),
      tx.festivalAccreditation.deleteMany({ where: { festivalId: festival.id } }),
    ]);

    // Deadlines are synced in place (not delete-and-recreate) so their ids stay
    // stable across saves — CategoryDeadlinePrice rows below are keyed by
    // deadlineId, and a fresh id every save would silently orphan any
    // per-deadline price an organizer had set.
    const existingDeadlines = existing?.deadlines ?? [];
    const existingDeadlineIds = new Set(existingDeadlines.map((d) => d.id));
    const createdDeadlineIds: string[] = [];
    for (let i = 0; i < b.deadlines.length; i++) {
      const d = b.deadlines[i];
      const reuseId = d.id && existingDeadlineIds.has(d.id) ? d.id : null;
      if (reuseId) {
        const updated = await tx.festivalDeadline.update({
          where: { id: reuseId },
          data: { title: d.title, date: toDateOrNull(d.date), sortOrder: i },
        });
        createdDeadlineIds.push(updated.id);
      } else {
        const created = await tx.festivalDeadline.create({
          data: { festivalId: festival.id, title: d.title, date: toDateOrNull(d.date), sortOrder: i },
        });
        createdDeadlineIds.push(created.id);
      }
    }
    const keptDeadlineIds = new Set(createdDeadlineIds);
    const removedDeadlineIds = existingDeadlines.filter((d) => !keptDeadlineIds.has(d.id)).map((d) => d.id);
    if (removedDeadlineIds.length) {
      // CategoryDeadlinePrice rows for these deadlines cascade-delete with them.
      await tx.festivalDeadline.deleteMany({ where: { id: { in: removedDeadlineIds } } });
    }

    // Categories can be referenced by existing submissions (onDelete: Restrict),
    // so sync in place instead of delete-all-then-recreate: update existing rows,
    // create any new ones, and only delete removed rows that have no submissions.
    const existingCategories = await tx.festivalCategory.findMany({ where: { festivalId: festival.id }, orderBy: { sortOrder: "asc" } });
    // dbId / deadlinePrices are matched or written separately below, not stored on the row.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const categoryData = b.categories.map(({ deadlineIndexes, deadlinePrices, dbId, ...c }) => ({
      ...c,
      // Always include the final deadline, even if an older client did not send it.
      deadlineIds: (finalHasContent && !deadlineIndexes.includes(finalDeadlineIdx) ? [...deadlineIndexes, finalDeadlineIdx] : deadlineIndexes)
        .map(i => createdDeadlineIds[i]).filter((id): id is string => !!id),
      ...(isStandardPlan ? { standardFee: "", premiumFee: "", proFee: "", studentFee: "" } : {}),
    }));
    // Match each submitted category to its saved row by id (so reordering moves
    // the row instead of overwriting another category's data). A client that
    // sends no ids at all (older cached page) falls back to matching by position.
    const existingIds = new Set(existingCategories.map((c) => c.id));
    const matchById = b.categories.some((c) => c.dbId && existingIds.has(c.dbId));
    const claimed = new Set<string>();
    const categoryIds: string[] = [];
    for (let i = 0; i < categoryData.length; i++) {
      const wantedId = matchById ? b.categories[i].dbId : existingCategories[i]?.id;
      const matchId = wantedId && existingIds.has(wantedId) && !claimed.has(wantedId) ? wantedId : null;
      if (matchId) {
        claimed.add(matchId);
        const updated = await tx.festivalCategory.update({ where: { id: matchId }, data: { ...categoryData[i], sortOrder: i } });
        categoryIds.push(updated.id);
      } else {
        const created = await tx.festivalCategory.create({
          data: { festivalId: festival.id, ...categoryData[i], sortOrder: i },
        });
        categoryIds.push(created.id);
      }
    }
    for (const cat of existingCategories) {
      if (claimed.has(cat.id)) continue;
      const inUse = await tx.submission.count({ where: { categoryId: cat.id } });
      if (inUse === 0) await tx.festivalCategory.delete({ where: { id: cat.id } });
    }

    // Sync per-(category, deadline) fee overrides: replace each surviving
    // category's price rows wholesale from the payload — deadline ids are
    // stable now (see above), so this doesn't lose the link, only re-applies
    // whatever the organizer currently has entered.
    await tx.categoryDeadlinePrice.deleteMany({ where: { categoryId: { in: categoryIds } } });
    const priceRows = categoryIds.flatMap((categoryId, i) => {
      const prices = isStandardPlan ? [] : (b.categories[i]?.deadlinePrices ?? []);
      return prices.flatMap((p) => {
        const deadlineId = createdDeadlineIds[p.deadlineIndex];
        const hasOverride = p.standardFee || p.premiumFee || p.proFee || p.studentFee;
        if (!deadlineId || !hasOverride) return [];
        return [{
          categoryId,
          deadlineId,
          standardFee: p.standardFee || null,
          premiumFee: p.premiumFee || null,
          proFee: p.proFee || null,
          studentFee: p.studentFee || null,
        }];
      });
    });
    if (priceRows.length) {
      await tx.categoryDeadlinePrice.createMany({ data: priceRows });
    }
    // Created one at a time (in order) so we capture each row's generated id —
    // Match only rows owned by this festival. Keep referenced IDs stable.
    const dates = existing?.eventDates ?? [];
    const venues = existing?.venues ?? [];
    const ids = new Set<string>();
    const createdEventDateIds:string[]=[];
    for (const [sortOrder,d] of b.eventDates.entries()) {
      const old = d.dbId ? dates.find(row=>row.id===d.dbId) : !b.version ? dates[sortOrder] : null;
      if ((d.dbId && !old) || (old && ids.has(old.id))) throw new StaleEdit();
      const data={title:d.title||null,date:toDateOrNull(d.date),endDate:toDateOrNull(d.endDate),timingFrom:d.timingFrom||null,timingTo:d.timingTo||null,timezone:d.timezone||null,sortOrder};
      const row=old ? await tx.festivalEventDate.update({where:{id:old.id},data}) : await tx.festivalEventDate.create({data:{festivalId:festival.id,...data}});
      ids.add(row.id);
      createdEventDateIds.push(row.id);
    }
    for (const [sortOrder,v] of b.venues.entries()) {
      const old = v.dbId ? venues.find(row=>row.id===v.dbId) : !b.version ? venues[sortOrder] : null;
      if ((v.dbId && !old) || (old && ids.has(old.id))) throw new StaleEdit();
      const data={name:v.name,address:v.address,mapUrl:v.mapUrl,city:v.city,region:v.region,country:v.country,postalCode:v.postalCode,capacity:Number(v.capacity)||null,
        assignedDates:v.assignedDateIndexes.map(idx=>createdEventDateIds[idx]).filter(Boolean),sortOrder};
      const row=old ? await tx.festivalVenue.update({where:{id:old.id},data}) : await tx.festivalVenue.create({data:{festivalId:festival.id,...data}});
      ids.add(row.id);
    }
    for(const row of dates) if (!ids.has(row.id)) {
      if(row._count.screeningPlaylistSchedules) throw new LinkedRow();
      await tx.festivalEventDate.delete({where:{id:row.id}});
    }
    for(const row of venues) if (!ids.has(row.id)) {
      if(row._count.ticketOrders || row._count.ticketVenueDates) throw new LinkedRow();
      await tx.festivalVenue.delete({where:{id:row.id}});
    }
    if (b.organizers.length) {
      await tx.festivalOrganizer.createMany({
        data: b.organizers.map((o, i) => ({
          festivalId: festival.id,
          name: o.name,
          designation: o.position || null,
          image: o.image || null,
          sortOrder: i,
        })),
      });
    }
    if (b.rules.length) {
      await tx.festivalRule.createMany({
        data: b.rules.map((r, i) => ({ festivalId: festival.id, ...r, sortOrder: i })),
      });
    }
    if (b.awards.length) {
      await tx.festivalAward.createMany({
        data: b.awards.map((a, i) => ({
          festivalId: festival.id,
          title: a.title,
          description: a.description || null,
          icon: a.icon || null,
          sortOrder: i,
        })),
      });
    }
    if (b.attachments.length) {
      await tx.festivalAttachment.createMany({
        data: b.attachments.map((a, i) => ({ festivalId: festival.id, ...a, sortOrder: i })),
      });
    }
    if (b.galleryImages.length) {
      await tx.festivalGallery.createMany({
        data: b.galleryImages.map((url, i) => ({ festivalId: festival.id, url, sortOrder: i, isFeatured: b.galleryFeatured.includes(i) })),
      });
    }
    const validSponsors = b.sponsors.filter(s => s.logo.trim());
    if (validSponsors.length) {
      await tx.festivalSponsor.createMany({
        data: validSponsors.map((s, i) => ({ festivalId: festival.id, title: s.title.trim() || null, logo: s.logo, sortOrder: i })),
      });
    }
    const validNews = b.news.filter(n => n.newsName.trim());
    if (validNews.length) {
      await tx.festivalNews.createMany({
        data: validNews.map((n, i) => ({
          festivalId: festival.id,
          newsName: n.newsName,
          publisherName: n.publisherName || null,
          thumbnailUrl: n.thumbnailUrl || null,
          newsUrl: n.newsUrl || null,
          sortOrder: i,
        })),
      });
    }
    if (b.accreditations.length) {
      await tx.festivalAccreditation.createMany({
        data: b.accreditations.map((a, i) => ({
          festivalId: festival.id,
          type: a.type,
          title: a.title || null,
          subtitle: a.subtitle || null,
          logo: a.logo || null,
          sortOrder: i,
        })),
      });
    }
    const socialEntries = Object.entries(b.socialLinks).filter(([, url]) => url);
    if (socialEntries.length) {
      await tx.festivalSocialLink.createMany({
        data: socialEntries.map(([platform, url]) => ({ festivalId: festival.id, platform, url })),
      });
    }

    return festival.id;
  });
  } catch (err) {
    if (err instanceof StaleEdit) return conflict();
    if (err instanceof LinkedRow) return problem("This venue or session is attached to tickets or a screening playlist. Remove its assignments first.","SESSION_IN_USE",409);
    if (err instanceof FestivalLimitError) {
      return NextResponse.json(
        { error: { code: "FESTIVAL_LIMIT_REACHED", message: err.message } },
        { status: 403 },
      );
    }
    throw err;
  }

  // The dashboard only needs a handful of fields back after a save (status,
  // slug, counters, and the saved row ids so the next save updates in place).
  // Re-reading the whole festival here — ~20 queries plus every gallery /
  // sponsor / attachment image — is what made saving slow; a fresh GET
  // /festivals/mine still returns everything.
  const festival = await prisma.festival.findUnique({
    where: { id: festivalId },
    select: {
      id:true, setupRevision:true, suspended:true,
      venues:{select:{id:true},orderBy:{sortOrder:"asc" as const}},
      slug: true,
      visibility: true,
      publishedAt: true,
      approvalStatus: true,
      rejectionReason: true,
      dateChangesUsed: true,
      timeChangesUsed: true,
      slugChangedOnce: true,
      deadlines: { select: { id: true }, orderBy: { sortOrder: "asc" as const } },
      eventDates: { select: { id: true }, orderBy: { sortOrder: "asc" as const } },
      categories: { select: { id: true }, orderBy: { sortOrder: "asc" as const } },
    },
  });
  return NextResponse.json({ data: festival });
}
