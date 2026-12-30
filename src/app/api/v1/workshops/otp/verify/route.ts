import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyEmailCode } from "@/lib/server/email-otp";
import { issueWorkshopEmailProof } from "@/lib/workshops/email-proof";

export const dynamic = "force-dynamic";
const bodySchema = z.object({
  email: z.string().trim().email().max(180),
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit verification code."),
});

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: parsed.error.issues[0]?.message || "Invalid verification input." } },
      { status: 400, headers: { "Cache-Control": "private, no-store" } },
    );
  }
  const verifyRes = await verifyEmailCode("checkout", parsed.data.email, parsed.data.code, async () => {});
  if (verifyRes) return verifyRes;

  const proof = await issueWorkshopEmailProof(parsed.data.email);
  return NextResponse.json(
    { data: { verified: true, email: parsed.data.email.toLowerCase(), proof } },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
