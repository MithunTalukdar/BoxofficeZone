import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { storeFile } from "@/lib/storage";
import { optionalLinksSchema } from "@/lib/verification-uploads";

export async function GET() {
  const { creatorId, error } = await requireCreatorAccess("settings", "view");
  if (error) return error;

  const [profile, request_] = await Promise.all([
    prisma.creatorProfile.findUnique({ where: { userId: creatorId! }, select: { isVerified: true } }),
    prisma.creatorVerificationRequest.findUnique({ where: { userId: creatorId! } }),
  ]);

  return NextResponse.json({
    data: {
      isVerified: profile?.isVerified ?? false,
      status: profile?.isVerified ? "verified" : (request_?.status ?? "unverified"),
      submittedAt: request_?.submittedAt ?? null,
      reviewNote: request_?.reviewNote ?? null,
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
});

export async function POST(req: Request) {
  const { creatorId, error } = await requireCreatorAccess("settings", "manage");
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
  const { idProof, idProofFilename, contactInfo, pastWorkLinks } = parsed.data;

  const { url: idProofUrl } = await storeFile({ data: idProof, filename: idProofFilename || undefined });

  const verification = await prisma.creatorVerificationRequest.upsert({
    where: { userId: creatorId! },
    create: {
      userId: creatorId!,
      idProofUrl,
      idProofFilename: idProofFilename || null,
      contactInfo,
      pastWorkLinks,
      pastWorkName: null,
      pastWorkAttachmentUrl: null,
      pastWorkAttachmentFilename: null,
      status: "pending",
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
    },
  });

  return NextResponse.json({ data: verification });
}
