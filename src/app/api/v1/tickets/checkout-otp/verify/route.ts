import { verifyEmailCode } from "@/lib/server/email-otp";
import { randomUUID } from "node:crypto";
import { buyerHash, proofCookie, proofKey } from "@/lib/server/ticket-checkout";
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
  const failure = await verifyEmailCode("checkout", parsed.data.email, parsed.data.otp, async tx => {
    await tx.verification.create({ data: {
      id: randomUUID(), identifier: proofKey(token), value: buyerHash(parsed.data.email),
      expiresAt: new Date(Date.now() + 600_000),
    } });
  });
  if (failure) return failure;
  const response = NextResponse.json({ data: { verified: true } }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set(proofCookie, token, { httpOnly: true, sameSite: "lax", maxAge: 600,
    path: "/api/v1/tickets", secure: new URL(request.url).protocol === "https:" });
  return response;
}
