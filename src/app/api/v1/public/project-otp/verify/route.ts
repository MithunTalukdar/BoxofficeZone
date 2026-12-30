import { verifyEmailCode } from "@/lib/server/email-otp";
import { randomUUID } from "node:crypto";
import { projectOwnerKey, projectProofCookie, projectProofPath, projectProofSeconds, proofKey } from "@/lib/server/project-otp";
import { NextResponse } from "next/server";
import { z } from "zod";

const bodySchema = z.object({ email: z.string().trim().email(), otp: z.string().regex(/^\d{6}$/) });

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Please enter the complete 6-digit code." } },
      { status: 400 },
    );
  }
  const token = randomUUID();
  const failure = await verifyEmailCode("quick-project", parsed.data.email, parsed.data.otp, async tx => {
    const owner = projectOwnerKey(parsed.data.email);
    await tx.verification.deleteMany({ where: { identifier: { startsWith: "quick-project-proof:" }, value: owner } });
    await tx.verification.create({ data: {
      id: randomUUID(), identifier: proofKey(token), value: owner,
      expiresAt: new Date(Date.now() + projectProofSeconds * 1000),
    } });
  });
  if (failure) return failure;
  const response = NextResponse.json({ data: { verified: true } }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set(projectProofCookie, token, {
    httpOnly: true, sameSite: "lax", maxAge: projectProofSeconds,
    path: projectProofPath, secure: new URL(request.url).protocol === "https:",
  });
  return response;
}
