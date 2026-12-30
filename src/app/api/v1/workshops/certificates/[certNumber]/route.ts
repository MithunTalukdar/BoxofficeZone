import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ certNumber: string }> }
) {
  const { certNumber } = await context.params;
  const cert = await prisma.workshopCertificate.findUnique({
    where: { certificateNumber: certNumber.trim().toUpperCase() },
    select: {
      certificateNumber: true,
      participantName: true,
      workshopTitle: true,
      providerName: true,
      workshopDateLabel: true,
      certificateType: true,
      authorizedSignature: true,
      issuedAt: true,
      revokedAt: true,
    },
  });

  if (!cert) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Certificate not found." } }, { status: 404 });
  }

  return NextResponse.json({
    data: {
      ...cert,
      issuedAt: cert.issuedAt.toISOString(),
      revokedAt: cert.revokedAt?.toISOString() ?? null,
      valid: cert.revokedAt === null,
    },
  });
}
