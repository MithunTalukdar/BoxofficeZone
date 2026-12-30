import { NextResponse } from "next/server";
import { z } from "zod";
import { sendEmailCode } from "@/lib/server/email-otp";
import { checkoutOtpEmail } from "@/lib/email-templates";

export const dynamic = "force-dynamic";
const bodySchema = z.object({ email: z.string().trim().email().max(180) });

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "Please enter a valid email address." } },
      { status: 400, headers: { "Cache-Control": "private, no-store" } },
    );
  }
  return sendEmailCode("checkout", parsed.data.email, checkoutOtpEmail);
}
