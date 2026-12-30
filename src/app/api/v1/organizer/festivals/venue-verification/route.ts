import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizer, getOrganizerFestival } from "@/lib/organizer-auth";
import { storeFile } from "@/lib/storage";
import { venueSummary, verificationTarget } from "@/lib/festival-setup";
import {
  VERIFICATION_MAX_FILES,
  VERIFICATION_MAX_FILE_BYTES,
  dataUrlBytes,
  fileUploadSchema,
  httpLinkSchema,
  optionalLinksSchema,
} from "@/lib/verification-uploads";

// Festival Verification Details — submitted from the Physical / Online event
// popup on Manage Festival. Physical events prove their venue with documents;
// online events prove their screening setup (BoxOfficeZone player, or the
// external platform's access link(s) assigned to event dates).
const bodySchema = z.object({
  eventMode: z.enum(["physical", "online"]).optional().default("physical"),
  contactInfo: z.string().trim().min(1).max(500),
  pastEventDocs: z.array(fileUploadSchema).max(VERIFICATION_MAX_FILES).optional().default([]),
  websiteLinks: optionalLinksSchema,
  proofDocs: z.array(fileUploadSchema).max(5).optional().default([]),
  streamingPlatform: z.enum(["builtin", "external"]).optional(),
  // assignedDates: readable "YYYY-MM-DD HH:MM–HH:MM" labels of the event
  // dates the link plays on (empty = every date).
  platformLinks: z
    .array(z.object({ url: z.string(), assignedDates: z.array(z.string().max(100)).max(100).optional().default([]) }))
    .max(20)
    .optional()
    .default([]),
});

export async function POST(req: Request) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const festival = await getOrganizerFestival(session!.user.id);
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "No festival found for this organizer." } }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    const linkIssue = parsed.error.issues.find((i) => i.path[0] === "websiteLinks");
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: linkIssue ? "Please enter valid website / social media links (https://…)." : "Invalid payload." } },
      { status: 400 },
    );
  }
  const { eventMode, contactInfo, pastEventDocs, websiteLinks, proofDocs, streamingPlatform, platformLinks } = parsed.data;

  if (festival.eventMode !== eventMode) return NextResponse.json({error:{code:"FORMAT_MISMATCH",message:"Save the selected format before requesting verification."}},{status:409});
  const documents = [...pastEventDocs,...proofDocs];
  if (documents.some(d=>!/^data:(application\/(pdf|msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document)|image\/(jpeg|png|webp));base64,[a-zA-Z0-9+/]+={0,2}$/.test(d.data))) {
    return NextResponse.json({error:{code:"INVALID_FILE",message:"Upload a PDF, Word, JPEG, WebP or PNG document."}},{status:400});
  }
  const tooBig = documents.find(d=>dataUrlBytes(d.data)>VERIFICATION_MAX_FILE_BYTES);
  if (tooBig) {
    return NextResponse.json(
      { error: { code: "FILE_TOO_LARGE", message: `${tooBig.filename || "An attachment"} is larger than 1 MB.` } },
      { status: 400 },
    );
  }

  let cleanPlatformLinks: { url: string; assignedDates: string[] }[] = [];
  if (eventMode === "physical") {
    if (proofDocs.length === 0) {
      return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Please upload proof of venue." } }, { status: 400 });
    }
  } else {
    if (!streamingPlatform) {
      return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Please choose how your festival will be screened." } }, { status: 400 });
    }
    if (streamingPlatform === "external") {
      cleanPlatformLinks = platformLinks
        .map((l) => ({ url: l.url.trim(), assignedDates: l.assignedDates }))
        .filter((l) => l.url);
      if (cleanPlatformLinks.length === 0) {
        return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Please add at least one platform access link." } }, { status: 400 });
      }
      if (cleanPlatformLinks.some((l) => !httpLinkSchema.safeParse(l.url).success)) {
        return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Platform access links must be valid https:// URLs." } }, { status: 400 });
      }
    }
  }

  const store = (docs: { data: string; filename: string }[]) =>
    Promise.all(
      docs.map(async (d) => {
        const { url } = await storeFile({ data: d.data, filename: d.filename || undefined });
        return { url, filename: d.filename || null };
      }),
    );
  const venues = eventMode==="physical" ? await prisma.festivalVenue.findMany({ where:{festivalId:festival.id}, orderBy:{sortOrder:"asc"} }) : [];
  if (eventMode==="physical" && (!venues.length || venues.some(v=>!v.name.trim()||!v.address?.trim()))) {
    return NextResponse.json({error:{code:"VENUE_REQUIRED",message:"Save the venue name and address before submitting proof."}},{status:400});
  }
  if (eventMode==="online" && verificationTarget(eventMode,null,streamingPlatform??null,cleanPlatformLinks)!==
      verificationTarget(eventMode,null,festival.streamingPlatform,festival.externalStreamLinks)) {
    return NextResponse.json({error:{code:"LINK_MISMATCH",message:"Save the current screening method and links before submitting."}},{status:409});
  }
  const storedProofDocs = eventMode === "physical" ? await store(proofDocs) : [];
  const storedPastEventDocs = await store(pastEventDocs);
  const fields = {
    eventMode,
    contactInfo,
    venueNameAddress: venueSummary(venues),
    pastEventHistory: null,
    websiteOrSocial: null,
    websiteLinks,
    pastEventDocs: storedPastEventDocs,
    proofDocs: storedProofDocs,
    streamingPlatform: eventMode === "online" ? streamingPlatform ?? null : null,
    platformLinks: cleanPlatformLinks,
    status: "pending",
  };

  const verification = await prisma.$transaction(async tx=>{
    const current=await tx.festival.updateMany({where:{id:festival.id,updatedAt:festival.updatedAt},data:{isVerified:false}});
    if(!current.count) return null;
    return tx.festivalVenueVerification.upsert({
      where: { festivalId: festival.id },
      create: { festivalId: festival.id, ...fields },
      update: { ...fields, submittedAt: new Date(), reviewedAt: null, reviewedById: null, reviewNote: null },
    });
  });
  if (!verification) return NextResponse.json({error:{message:"The festival changed. Reload and review your details."}},{status:409});

  return NextResponse.json({ data: verification });
}
