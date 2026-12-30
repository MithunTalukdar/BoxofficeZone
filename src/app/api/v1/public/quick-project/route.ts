import { cookies } from "next/headers";
import { projectOwnerKey, projectProofCookie, projectProofPath, proofKey } from "@/lib/server/project-otp";
import { NextResponse } from "next/server";
import { randomBytes, randomUUID } from "crypto";
import { z } from "zod";
import { auth, prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { creatorAccountReadyEmail } from "@/lib/email-templates";
import { slugifyUsername } from "@/lib/creator-profile-mapper";
import { getSiteUrl } from "@/lib/site-url";
import { projectMediaLink, projectImageId } from "@/lib/project-media-link";
import { isBunnyUrl } from "@/lib/bunny-shared";
import { canClaimVideo, claimVideo } from "@/lib/server/video-assets";

const RESET_TOKEN_TTL_SECONDS = 3600;

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function randomSuffix() {
  return Math.random().toString(36).slice(2, 6);
}

function generateTempPassword() {
  // Only the reset link is sent to the creator.
  return randomBytes(9).toString("base64url");
}

const bodySchema = z.object({
  // Project Info (step 1)
  title: z.string().trim().min(1),
  projectType: z.string().trim().min(1),
  language: z.string().optional(),
  synopsis: z.string().optional(),
  mediaMethod: z.enum(["file", "url"]),
  mediaUrl: z.string().trim().min(1).refine((value) => !!projectMediaLink(value), {
    message: "Must be a valid http:// or https:// URL.",
  }),
  // Returned with the video upload — proves mediaUrl is this visitor's own.
  mediaClaimToken: z.string().optional(),
  // Contact Details (step 2)
  name: z.string().trim().min(1),
  email: z.string().email(),
  // Complete Profile (step 3)
  city: z.string().trim().min(1),
  country: z.string().trim().min(1),
  slug: z.string().trim().min(1),
});

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Please complete all required fields.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;
  const email = b.email.trim().toLowerCase();
  const token = (await cookies()).get(projectProofCookie)?.value;
  const verifyAgain = () => NextResponse.json({
    error: { code: "VERIFICATION_REQUIRED", message: "Please verify your email again to finish creating this project." },
  }, { status: 403 });
  if (!token) return verifyAgain();
  const proof = {
    identifier: proofKey(token), value: projectOwnerKey(email),
  };
  const verified = await prisma.verification.findFirst({
    where: { ...proof, expiresAt: { gt: new Date() } }, select: { id: true },
  });
  if (!verified) return verifyAgain();
  if ((isBunnyUrl(b.mediaUrl) || projectImageId(b.mediaUrl)) && !(await canClaimVideo(b.mediaUrl, b.mediaClaimToken))) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Please upload your video again." } },
      { status: 400 },
    );
  }
  const name = b.name.trim();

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

  const requestedSlug = slugify(b.slug) || slugify(b.title) || "project";
  const slugTaken = await prisma.project.findUnique({ where: { slug: requestedSlug }, select: { id: true } });
  if (slugTaken) {
    return NextResponse.json(
      {
        error: {
          code: "SLUG_TAKEN",
          message: "That project URL was just taken. Please try another.",
          suggestion: `${requestedSlug}-${randomSuffix()}`,
        },
      },
      { status: 409 },
    );
  }

  // Preserve the proof for correctable input errors. Only the first
  // submission with a matching, unexpired proof may start signup.
  const consumed = await prisma.verification.deleteMany({
    where: { id: verified.id, ...proof, expiresAt: { gt: new Date() } },
  });
  if (consumed.count !== 1) return verifyAgain();

  const tempPassword = generateTempPassword();

  let userId: string;
  try {
    const signUpResult = await auth.api.signUpEmail({
      body: { name, email, password: tempPassword } as never,
    });
    userId = (signUpResult as { user: { id: string } }).user.id;
  } catch {
    console.error("Quick-project signup failed");
    return NextResponse.json(
      { error: { code: "SIGNUP_FAILED", message: "Couldn't create your account. Please try again." } },
      { status: 502 },
    );
  }

  try {
    // We already verified this email ourselves via the OTP step — mark it
    // verified so the account isn't stuck behind better-auth's own
    // (unconfigured) email-verification gate.
    const usernameBase = slugifyUsername(name) || "creator";
    const username = usernameBase + "-" + userId.slice(0, 6);
    const resetToken = randomBytes(18).toString("base64url");
    const project = await prisma.$transaction(async tx => {
      await tx.user.update({ where: { id: userId }, data: { emailVerified: true } });

      await tx.creatorProfile.create({
        data: { userId, username, city: b.city.trim(), country: b.country.trim() },
      });

      const mainFileSizeMB = (isBunnyUrl(b.mediaUrl) || projectImageId(b.mediaUrl))
        ? await claimVideo(tx, b.mediaUrl, b.mediaClaimToken, userId) : 0;
      const draft = await tx.project.create({
        data: {
          slug: requestedSlug,
          creatorId: userId,
          title: b.title.trim(),
          projectType: b.projectType,
          language: b.language?.trim() || null,
          synopsis: b.synopsis?.trim() || null,
          mainProjectUrl: (isBunnyUrl(b.mediaUrl) || projectImageId(b.mediaUrl)) ? b.mediaUrl.split(/[?#]/)[0] : b.mediaUrl,
          mainFileSizeMB,
          visibility: "draft",
        },
        select: { id: true, slug: true },
      });

      // Create a single-use Better Auth reset link for the welcome message.
      await tx.verification.create({
        data: {
          id: randomUUID(),
          identifier: `reset-password:${resetToken}`,
          value: userId,
          expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_SECONDS * 1000),
        },
      });
      return draft;
    });
    const resetUrl = `${getSiteUrl()}/api/auth/reset-password/${resetToken}?callbackURL=${encodeURIComponent("/reset-password")}`;

    let emailSent = true;
    try {
      await sendEmail({
        to: email,
        subject: "Your BoxOfficeZone creator account is ready",
        html: creatorAccountReadyEmail({ name, resetUrl }),
      });
    } catch {
      console.error("Creator account ready email unavailable");
      emailSent = false;
    }

    const response = NextResponse.json({
      data: { creatorUsername: username, projectSlug: project.slug, emailSent },
    }, { status: 201, headers: { "Cache-Control": "no-store" } });
    response.cookies.set(projectProofCookie, "", { path: projectProofPath, httpOnly: true, maxAge: 0 });
    return response;
  } catch {
    // Something after account creation failed — clean up the orphaned user
    // (cascades the profile/project too) so the email can be retried fresh.
    console.error("Quick-project setup failed, rolling back the new account");
    await prisma.user.delete({ where: { id: userId } }).catch(() => {});
    return NextResponse.json(
      { error: { code: "SUBMIT_FAILED", message: "Something went wrong saving your project. Please try again." } },
      { status: 500 },
    );
  }
}
