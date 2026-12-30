import { sendEmailCode } from "@/lib/server/email-otp";
import { checkoutOtpEmail } from "@/lib/email-templates";
import { NextResponse } from "next/server";
import { z } from "zod";

const bodySchema = z.object({ email: z.string().trim().email() });

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Please enter a valid email address." } },
      { status: 400 },
    );
  }
  return sendEmailCode("checkout", parsed.data.email, checkoutOtpEmail);
}
