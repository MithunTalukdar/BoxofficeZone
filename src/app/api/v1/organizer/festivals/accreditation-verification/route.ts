import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizer, getOrganizerFestival } from "@/lib/organizer-auth";
import { storeFile } from "@/lib/storage";

export async function GET() {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const festival = await getOrganizerFestival(session!.user.id);
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "No festival found for this organizer." } }, { status: 404 });
  }

  const verification = await prisma.festivalAccreditationVerification.findUnique({
    where: { festivalId: festival.id },
    include: { proofs: { orderBy: { sortOrder: "asc" } } },
  });

  return NextResponse.json({ data: verification });
}

const bodySchema = z.object({
  accreditationTypes: z.array(z.string()).default([]),
  proofs: z
    .array(
      z.object({
        name: z.string().min(1),
        // Either a base64 data URL from a file upload (stored via storeFile)
        // or an already-hosted URL pasted directly — the submit UI offers both.
        document: z.string().optional().default(""),
        documentFilename: z.string().optional().default(""),
        documentUrl: z.string().optional().default(""),
      }),
    )
    .min(1),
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
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }
  const { accreditationTypes, proofs } = parsed.data;

  const proofData = await Promise.all(
    proofs.map(async (p, i) => ({
      name: p.name,
      documentUrl: p.document
        ? (await storeFile({ data: p.document, filename: p.documentFilename || undefined })).url
        : (p.documentUrl || null),
      documentFilename: p.document ? (p.documentFilename || null) : null,
      sortOrder: i,
    })),
  );

  const verification = await prisma.$transaction(async (tx) => {
    await tx.festivalAccreditationVerification.upsert({
      where: { festivalId: festival.id },
      create: { festivalId: festival.id, accreditationTypes, status: "pending" },
      update: { accreditationTypes, status: "pending", reviewedAt: null, reviewedById: null, reviewNote: null },
    });
    await tx.festivalAccreditationProof.deleteMany({ where: { verification: { festivalId: festival.id } } });
    return tx.festivalAccreditationVerification.update({
      where: { festivalId: festival.id },
      data: { proofs: { create: proofData } },
      include: { proofs: { orderBy: { sortOrder: "asc" } } },
    });
  });

  return NextResponse.json({ data: verification });
}
