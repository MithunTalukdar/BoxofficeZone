import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import {
  CREATOR_PROFILE_INCLUDE,
  creatorProfileBodySchema,
  creatorProfileScalarData,
  creatorProfileNestedCreateData,
  mapCreatorProfileToPublic,
  mapProjectToCreatorProject,
  slugifyUsername,
} from "@/lib/creator-profile-mapper";
import { PROJECT_FULL_INCLUDE } from "@/lib/project-mapper";

const AWARD_SELECTION_STATUSES = ["Award/Prize Winner", "Winner"];
const OFFICIAL_SELECTION_STATUSES = ["Selected", "Finalist", "Semi-Finalist", "Quarter-Finalist", "Nominee", "Honourable Mention"];

async function ensureProfile(userId: string, userName: string) {
  let profile = await prisma.creatorProfile.findUnique({ where: { userId }, include: CREATOR_PROFILE_INCLUDE });
  if (!profile) {
    const base = slugifyUsername(userName) || "creator";
    const username = `${base}-${userId.slice(0, 6)}`;
    profile = await prisma.creatorProfile.create({ data: { userId, username }, include: CREATOR_PROFILE_INCLUDE });
  }
  return profile;
}

async function buildResponse(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const profile = await ensureProfile(userId, user.name);

  const [submissions, projects] = await Promise.all([
    prisma.submission.findMany({ where: { creatorId: userId }, select: { selectionStatus: true } }),
    prisma.project.findMany({ where: { creatorId: userId }, include: PROJECT_FULL_INCLUDE }),
  ]);

  const stats = {
    totalSubmissions: submissions.length,
    totalAwards: submissions.filter((s) => AWARD_SELECTION_STATUSES.includes(s.selectionStatus)).length,
    totalOfficialSelections: submissions.filter((s) => OFFICIAL_SELECTION_STATUSES.includes(s.selectionStatus)).length,
  };

  const mappedProjects = projects.map((p, i) => mapProjectToCreatorProject(p, i));

  return mapCreatorProfileToPublic(profile, user, stats, mappedProjects);
}

export async function GET() {
  const { creatorId, error } = await requireCreatorAccess("settings", "view");
  if (error) return error;

  const data = await buildResponse(creatorId!);
  return NextResponse.json({ data });
}

export async function PUT(request: Request) {
  const { creatorId, creator, error } = await requireCreatorAccess("settings", "manage");
  if (error) return error;

  const parsed = creatorProfileBodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;
  const userId = creatorId!;

  await ensureProfile(userId, creator!.name);

  try {
    await prisma.$transaction(async (tx) => {
      if (b.name) {
        await tx.user.update({ where: { id: userId }, data: { name: b.name } });
      }

      await Promise.all([
        tx.creatorSocialLink.deleteMany({ where: { profile: { userId } } }),
        tx.creatorEducation.deleteMany({ where: { profile: { userId } } }),
        tx.creatorAccreditation.deleteMany({ where: { profile: { userId } } }),
        tx.creatorNews.deleteMany({ where: { profile: { userId } } }),
        tx.creatorAttachment.deleteMany({ where: { profile: { userId } } }),
        tx.creatorGalleryImage.deleteMany({ where: { profile: { userId } } }),
      ]);

      await tx.creatorProfile.update({
        where: { userId },
        data: {
          ...creatorProfileScalarData(b),
          ...creatorProfileNestedCreateData(b),
        },
      });
    });
  } catch (err: unknown) {
    if (err instanceof Error && "code" in err && (err as { code?: string }).code === "P2002") {
      return NextResponse.json({ error: { code: "CONFLICT", message: "That profile URL is already taken." } }, { status: 409 });
    }
    throw err;
  }

  const data = await buildResponse(userId);
  return NextResponse.json({ data });
}
