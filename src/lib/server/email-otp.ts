import { createHash, createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { auth, prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";

type Purpose = "quick-project" | "checkout";
const maxAttempts = 5;
const lifetime = 300_000;
const resendDelay = 30_000;

const otpIdentifier = (purpose: Purpose, email: string) => purpose + "-otp:" + email.trim().toLowerCase();
const otpId = (purpose: Purpose, identifier: string) =>
  (purpose === "quick-project" ? "project-otp-" : "checkout-otp-") + createHash("sha256").update(identifier).digest("hex");

function otpDigest(key: string, identifier: string, nonce: string, otp: string) {
  return createHmac("sha256", key).update(JSON.stringify([identifier, nonce, otp])).digest("hex");
}

export function emailOtpRecord(purpose: Purpose, key: string, email: string, otp: string) {
  const nonce = randomUUID();
  const identifier = otpIdentifier(purpose, email);
  return {
    id: otpId(purpose, identifier),
    identifier,
    value: ["0", nonce, otpDigest(key, identifier, nonce, otp)].join(":"),
    expiresAt: new Date(Date.now() + lifetime),
  };
}

export async function sendEmailCode(purpose: Purpose, email: string, template: (otp: string) => string) {
  const otp = String(randomInt(100000, 1000000));
  const code = emailOtpRecord(purpose, (await auth.$context).secret, email, otp);
  // A stable primary key serializes simultaneous sends, including first use.
  // Replace an expired or older code only if another request hasn't refreshed it.
  const reserved = await prisma.$transaction(async tx => {
    const inserted = await tx.verification.createMany({ data: [code], skipDuplicates: true });
    if (inserted.count) return true;
    const updated = await tx.verification.updateMany({
      where: { id: code.id, identifier: code.identifier, expiresAt: { lte: new Date(Date.now() + lifetime - resendDelay) } },
      data: { value: code.value, expiresAt: code.expiresAt },
    });
    return updated.count === 1;
  });
  if (!reserved) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Please wait a moment before requesting another code." } },
      { status: 429 },
    );
  }

  if (!process.env.RESEND_API_KEY?.trim() || !process.env.RESEND_FROM_EMAIL?.trim()) {
    await prisma.verification.deleteMany({ where: { id: code.id, value: { endsWith: code.value.slice(1) } } });
    return NextResponse.json(
      {
        error: {
          code: "EMAIL_NOT_CONFIGURED",
          message: "Email service isn't configured yet. Set RESEND_API_KEY and RESEND_FROM_EMAIL in .env.local.",
        },
      },
      { status: 503 },
    );
  }

  try {
    await sendEmail({
      to: email,
      subject: "Your BoxOfficeZone verification code",
      html: template(otp),
    });
  } catch {
    await prisma.verification.deleteMany({ where: { id: code.id, value: { endsWith: code.value.slice(1) } } });
    // Use 500 instead of 502 so Cloudflare preserves our JSON error body.
    return NextResponse.json(
      { error: { code: "EMAIL_FAILED", message: "Couldn't send the verification email. Please try again." } },
      { status: 500 },
    );
  }

  return NextResponse.json({ data: { sent: true } }, { status: 201 });
}

export async function verifyEmailCode(
  purpose: Purpose,
  email: string,
  candidate: string,
  issueProof: (tx: Prisma.TransactionClient) => Promise<void>,
) {
  const identifier = otpIdentifier(purpose, email);
  const record = await prisma.verification.findUnique({ where: { id: otpId(purpose, identifier) } });
  if (!record || record.expiresAt.getTime() < Date.now()) {
    return NextResponse.json(
      { error: { code: "EXPIRED", message: "This code has expired. Please request a new one." } },
      { status: 400 },
    );
  }
  const [attempt, nonce, hash] = record.value.split(":");
  const limited = () => NextResponse.json(
    { error: { code: "RATE_LIMITED", message: "Please request a new verification code." } },
    { status: 429 },
  );
  if (!nonce || !/^[a-f0-9]{64}$/.test(hash) || Number(attempt) >= maxAttempts) return limited();
  // Reserve one attempt before comparing. Concurrent requests that read the
  // same version cannot each test a candidate against it.
  const reservation = await prisma.verification.updateMany({
    where: { id: record.id, identifier, value: record.value, expiresAt: { gt: new Date() } },
    data: { value: [Number(attempt) + 1, nonce, hash].join(":") },
  });
  if (!reservation.count) return limited();
  const expected = otpDigest((await auth.$context).secret, identifier, nonce, candidate);
  if (!timingSafeEqual(Buffer.from(hash), Buffer.from(expected))) {
    if (Number(attempt) + 1 >= maxAttempts) return limited();
    return NextResponse.json(
      { error: { code: "INVALID_CODE", message: "Invalid code. Please try again." } },
      { status: 400 },
    );
  }

  const verified = await prisma.$transaction(async tx => {
    const used = await tx.verification.deleteMany({
      where: { id: record.id, identifier, value: { endsWith: ":" + nonce + ":" + hash }, expiresAt: { gt: new Date() } },
    });
    if (used.count !== 1) return false;
    await issueProof(tx);
    return true;
  });
  if (!verified) return NextResponse.json({ error: { code: "EXPIRED", message: "Please request a new code." } }, { status: 400 });
  return null;
}
