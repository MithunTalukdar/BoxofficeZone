import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizer } from "@/lib/organizer-auth";
import { storeFile } from "@/lib/storage";
import { optionalLinksSchema } from "@/lib/verification-uploads";

export async function GET() {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const [profile, request_] = await Promise.all([
    prisma.organizerProfile.findUnique({ where: { userId: session!.user.id }, select: { isVerified: true } }),
    prisma.organizerVerificationRequest.findUnique({ where: { userId: session!.user.id } }),
  ]);

  return NextResponse.json({
    data: {
      isVerified: profile?.isVerified ?? false,
      status: profile?.isVerified ? "verified" : (request_?.status ?? "unverified"),
      submittedAt: request_?.submittedAt ?? null,
      reviewNote: request_?.reviewNote ?? null,
      requestedVisibility: request_?.requestedVisibility ?? null,
    },
  });
}

// Verification Details form: any government ID, contact details (name,
// phone and email) and up to 5 optional past-work links.
const bodySchema = z.object({
  idProof: z.string().min(1),
  idProofFilename: z.string().optional().default(""),
  contactInfo: z.string().trim().min(1).max(500),
  pastWorkLinks: optionalLinksSchema,
  acknowledged: z.literal(true).optional(),
  // Public / Creator Profile click that opened the form — applied to the
  // organizer's Draft festival once an admin approves the verification.
  requestedVisibility: z.enum(["public", "creator"]).optional(),
});

export async function POST(req: Request) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const body = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const message = issue?.path[0] === "pastWorkLinks"
      ? "Please enter valid past work links (https://…)."
      : issue?.path[0] === "contactInfo"
        ? "Please enter your contact information."
        : "Invalid payload.";
    return NextResponse.json({ error: { code: "BAD_REQUEST", message } }, { status: 400 });
  }
  const { idProof, idProofFilename, contactInfo, pastWorkLinks, requestedVisibility } = parsed.data;

  const { url: idProofUrl } = await storeFile({ data: idProof, filename: idProofFilename || undefined });

  const verification = await prisma.organizerVerificationRequest.upsert({
    where: { userId: session!.user.id },
    create: {
      userId: session!.user.id,
      idProofUrl,
      idProofFilename: idProofFilename || null,
      contactInfo,
      pastWorkLinks,
      pastWorkName: null,
      pastWorkAttachmentUrl: null,
      pastWorkAttachmentFilename: null,
      status: "pending",
      requestedVisibility: requestedVisibility ?? null,
    },
    update: {
      idProofUrl,
      idProofFilename: idProofFilename || null,
      contactInfo,
      pastWorkLinks,
      pastWorkName: null,
      pastWorkAttachmentUrl: null,
      pastWorkAttachmentFilename: null,
      status: "pending",
      reviewedAt: null,
      reviewedById: null,
      reviewNote: null,
      requestedVisibility: requestedVisibility ?? null,
    },
  });

  return NextResponse.json({ data: verification });
}

// While a verification is still pending, the organizer can change which
// visibility they want applied once it is approved (clicking Public / Creator
// Profile again).
export async function PATCH(req: Request) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const parsed = z.object({ requestedVisibility: z.enum(["public", "creator"]) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }

  const result = await prisma.organizerVerificationRequest.updateMany({
    where: { userId: session!.user.id, status: "pending" },
    data: { requestedVisibility: parsed.data.requestedVisibility },
  });
  return NextResponse.json({ data: { updated: result.count > 0 } });
}
