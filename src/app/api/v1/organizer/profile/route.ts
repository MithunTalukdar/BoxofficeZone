import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizer } from "@/lib/organizer-auth";
import { saveDataUrlImage, LocalMediaError } from "@/lib/local-media";


async function ensureProfile(userId: string) {
  let profile = await prisma.organizerProfile.findUnique({ where: { userId } });
  if (!profile) {
    // Seed "Your Name"/avatar from the account (captured at signup) so the
    // fields aren't blank the first time an organizer opens their profile.
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, image: true } });
    profile = await prisma.organizerProfile.create({
      data: { userId, yourName: user?.name || null, profileImage: user?.image || null },
    });
  } else if (!profile.yourName && !profile.profileImage) {
    // Backfills profiles created before this seeding existed.
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, image: true } });
    if (user?.name || user?.image) {
      profile = await prisma.organizerProfile.update({
        where: { userId },
        data: { yourName: profile.yourName || user.name, profileImage: profile.profileImage || user.image },
      });
    }
  }
  return profile;
}

export async function GET() {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const profile = await ensureProfile(session!.user.id);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: session!.user.id }, select: { organizerMembership: true, createdAt: true } });
  const membership = user.organizerMembership === "free" ? undefined : ((user.organizerMembership.charAt(0).toUpperCase() + user.organizerMembership.slice(1)) as "Pro" | "Premium");
  const memberSince = String(user.createdAt.getFullYear());

  return NextResponse.json({ data: { ...profile, membership, memberSince } });
}

const bodySchema = z.object({
  yourName: z.string().optional(),
  orgName: z.string().optional(),
  profileUrl: z.string().optional(),
  contactEmail: z.string().optional(),
  orgBio: z.string().optional(),
  phoneNo: z.string().optional(),
  gender: z.string().optional(),
  birthdate: z.string().optional(),
  // A URL/path, or a data: URL upload that is stored on disk below.
  profileImage: z.string().max(15 * 1024 * 1024).optional(),
  position: z.string().optional(),
  role: z.string().optional(),
});

export async function PUT(request: Request) {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;
  const userId = session!.user.id;

  // Never persist base64 in User.image — it is copied into the session and
  // sent with every request. Store the file and keep only its URL.
  if (b.profileImage?.startsWith("data:")) {
    try {
      b.profileImage = (await saveDataUrlImage({ dataUrl: b.profileImage, dir: "avatars" })).link;
    } catch (err) {
      if (err instanceof LocalMediaError) {
        return NextResponse.json({ error: { code: "UPLOAD_FAILED", message: err.message } }, { status: 400 });
      }
      throw err;
    }
  }

  await ensureProfile(userId);

  if (b.profileUrl) {
    const dup = await prisma.organizerProfile.findUnique({ where: { profileUrl: b.profileUrl } });
    if (dup && dup.userId !== userId) {
      return NextResponse.json({ error: { code: "CONFLICT", message: "That profile URL is already taken." } }, { status: 409 });
    }
  }

  const [updated] = await prisma.$transaction([
    prisma.organizerProfile.update({
      where: { userId },
      data: {
        yourName: b.yourName || null,
        orgName: b.orgName || null,
        ...(b.profileUrl !== undefined ? { profileUrl: b.profileUrl || null } : {}),
        contactEmail: b.contactEmail || null,
        orgBio: b.orgBio || null,
        phoneNo: b.phoneNo || null,
        gender: b.gender || null,
        birthdate: b.birthdate || null,
        profileImage: b.profileImage || null,
        position: b.position || null,
        role: b.role || null,
      },
    }),
    // "Your Name" and "Profile Image" also drive the account's display name
    // and avatar everywhere else in the app (topbar, invoices, etc.) — keep
    // the User record in sync so editing here actually changes something.
    prisma.user.update({
      where: { id: userId },
      data: {
        ...(b.yourName ? { name: b.yourName } : {}),
        ...(b.profileImage ? { image: b.profileImage } : {}),
      },
    }),
  ]);

  return NextResponse.json({ data: updated });
}
