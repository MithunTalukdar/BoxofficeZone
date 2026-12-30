import { NextResponse } from "next/server";
import { randomBytes, randomUUID } from "crypto";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";
import { sendJudgeLoginInvite } from "@/lib/server/invitation-emails";
import { getSiteUrl } from "@/lib/site-url";
import { provisionJudgeLogin } from "@/lib/server/judge-login";

const RESET_TOKEN_TTL_SECONDS = 3600;

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireOrganizerAccess("judges", "manage");
  if (error) return error;

  const { id } = await params;
  const festival = await getOrganizerFestival(organizerId!);
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Judge not found." } }, { status: 404 });
  }

  const judge = await prisma.judge.findUnique({ where: { id } });
  if (!judge || judge.festivalId !== festival.id) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Judge not found." } }, { status: 404 });
  }

  // Already has a login — treat this as a resend rather than re-signup.
  if (judge.userId) {
    const user = await prisma.user.findUnique({ where: { id: judge.userId } });
    if (!user) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Linked account not found." } }, { status: 404 });
    }

    const resetToken = randomBytes(18).toString("base64url");
    await prisma.verification.create({
      data: {
        id: randomUUID(),
        identifier: `reset-password:${resetToken}`,
        value: user.id,
        expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_SECONDS * 1000),
      },
    });
    const resetUrl = `${getSiteUrl()}/api/auth/reset-password/${resetToken}?callbackURL=${encodeURIComponent("/reset-password")}`;

    await sendJudgeLoginInvite({ judge, festival, resetUrl }).catch((err) =>
      console.error("Failed to resend judge login invite email", err),
    );

    return NextResponse.json({ data: { id, userId: user.id, resent: true } });
  }

  try {
    const result = await provisionJudgeLogin(judge, festival);
    return NextResponse.json({ data: { id, ...result } }, { status: result.linkedExisting ? 200 : 201 });
  } catch (err) {
    console.error("Judge invite-login failed:", err);
    return NextResponse.json(
      { error: { code: "INVITE_FAILED", message: "Something went wrong creating the judge's login. Please try again." } },
      { status: 500 },
    );
  }
}
