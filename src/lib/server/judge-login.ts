import { randomBytes, randomUUID } from "crypto";
import { auth, prisma } from "@/lib/auth";
import { sendJudgeLoginInvite, sendJudgeAccessGranted } from "@/lib/server/invitation-emails";
import { getSiteUrl } from "@/lib/site-url";
import type { Festival, Judge } from "@/generated/prisma/client";

const RESET_TOKEN_TTL_SECONDS = 3600;

function generateTempPassword() {
  return randomBytes(9).toString("base64url");
}

/**
 * Provisions login access for a judge that doesn't have one yet (judge.userId is null).
 * Links an existing account with a matching email, or creates a new one — either way
 * the judge is emailed how to get in. Not for the "already has a login" resend case,
 * which the invite-login route handles separately.
 */
export async function provisionJudgeLogin(judge: Judge, festival: Pick<Festival, "id" | "name" | "slug">) {
  const existingUser = await prisma.user.findFirst({
    where: { email: { equals: judge.email, mode: "insensitive" } },
  });

  if (existingUser) {
    await prisma.$transaction([
      prisma.user.update({ where: { id: existingUser.id }, data: { hasJudgeAccess: true } }),
      prisma.judge.update({ where: { id: judge.id }, data: { userId: existingUser.id, acceptedAt: judge.acceptedAt ?? new Date() } }),
    ]);

    await sendJudgeAccessGranted({ judge, festival }).catch((err) =>
      console.error("Failed to send judge access granted email", err),
    );

    return { userId: existingUser.id, linkedExisting: true as const };
  }

  const tempPassword = generateTempPassword();
  const signUpResult = await auth.api.signUpEmail({
    body: { name: judge.name, email: judge.email, password: tempPassword } as never,
  });
  const userId = (signUpResult as { user: { id: string } }).user.id;

  try {
    await prisma.user.update({ where: { id: userId }, data: { emailVerified: true, hasJudgeAccess: true } });
    await prisma.judge.update({ where: { id: judge.id }, data: { userId, acceptedAt: judge.acceptedAt ?? new Date() } });

    const resetToken = randomBytes(18).toString("base64url");
    await prisma.verification.create({
      data: {
        id: randomUUID(),
        identifier: `reset-password:${resetToken}`,
        value: userId,
        expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_SECONDS * 1000),
      },
    });
    const festivalLoginUrl = `/festivals/${festival.slug}/login?intent=judge&redirect=${encodeURIComponent("/judge-dashboard")}`;
    const resetUrl = `${getSiteUrl()}/api/auth/reset-password/${resetToken}?callbackURL=${encodeURIComponent(festivalLoginUrl)}`;

    await sendJudgeLoginInvite({ judge, festival, resetUrl }).catch((err) =>
      console.error("Failed to send judge login invite email", err),
    );

    return { userId, linkedExisting: false as const };
  } catch (err) {
    console.error("Judge login provisioning post-signup steps failed, rolling back user:", err);
    await prisma.user.delete({ where: { id: userId } }).catch(() => {});
    throw err;
  }
}
