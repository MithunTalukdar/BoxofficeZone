import { profileViewer } from "@/lib/server/profile-access";
import { headers } from "next/headers";
import { auth, prisma } from "@/lib/auth";
import {
  CREATOR_PROFILE_INCLUDE,
  canViewCreatorProfile,
  mapCreatorProfileToPublic,
  mapProjectToCreatorProject,
} from "@/lib/creator-profile-mapper";
import { PROJECT_FULL_INCLUDE } from "@/lib/project-mapper";
import { jsonMedia } from "@/lib/media-externalize";

const AWARD_SELECTION_STATUSES = ["Award/Prize Winner", "Winner"];
const OFFICIAL_SELECTION_STATUSES = ["Selected", "Finalist", "Semi-Finalist", "Quarter-Finalist", "Nominee", "Honourable Mention"];

export async function GET(_request: Request, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;

  const profile = await prisma.creatorProfile.findUnique({ where: { username }, include: CREATOR_PROFILE_INCLUDE });
  if (!profile) {
    return jsonMedia({ error: { code: "NOT_FOUND", message: "Creator not found." } }, { status: 404 });
  }

  // Resolved once and used both for the whole-page gate below and for
  // per-field contact visibility (see mapCreatorProfileToPublic) — every
  // visitor needs a viewer context, not just non-"all" profiles.
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  const viewer = await profileViewer(prisma, profile.userId, session?.user);
  if (!canViewCreatorProfile(profile.profileVisibility, viewer)) return jsonMedia({ error: { code: "NOT_FOUND", message: "Creator not found." } }, { status: 404 });

  const user = await prisma.user.findUniqueOrThrow({ where: { id: profile.userId } });
  // An account in its 7-day deletion period has no public profile.
  if ((user.suspended || user.deletionScheduledAt) && !viewer.isOwner) {
    return jsonMedia({ error: { code: "NOT_FOUND", message: "Creator not found." } }, { status: 404 });
  }

  const [submissions, projects] = await Promise.all([
    prisma.submission.findMany({ where: { creatorId: profile.userId }, select: { selectionStatus: true } }),
    prisma.project.findMany({ where: { creatorId: profile.userId, visibility: "public", suspended: false }, include: PROJECT_FULL_INCLUDE }),
  ]);

  const stats = {
    totalSubmissions: submissions.length,
    totalAwards: submissions.filter((s) => AWARD_SELECTION_STATUSES.includes(s.selectionStatus)).length,
    totalOfficialSelections: submissions.filter((s) => OFFICIAL_SELECTION_STATUSES.includes(s.selectionStatus)).length,
  };

  const mappedProjects = projects.map((p, i) => mapProjectToCreatorProject(p, i));

  return jsonMedia({ data: mapCreatorProfileToPublic(profile, user, stats, mappedProjects, viewer) });
}
