import { sendEmailCode } from "@/lib/server/email-otp";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { projectSubmissionOtpEmail } from "@/lib/email-templates";

const bodySchema = z.object({ email: z.string().trim().email() });

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Please enter a valid email address." } },
      { status: 400 },
    );
  }
  const email = parsed.data.email.trim();

  const existingUser = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true },
  });
  if (existingUser) {
    return NextResponse.json(
      { error: { code: "EMAIL_TAKEN", message: "An account with this email already exists. Please sign in instead." } },
      { status: 409 },
    );
  }

  return sendEmailCode("quick-project", email, projectSubmissionOtpEmail);
}
