import { profileViewer } from "@/lib/server/profile-access";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { auth, prisma } from "@/lib/auth";
import {
  CREATOR_PROFILE_INCLUDE,
  canViewCreatorProfile,
  mapCreatorProfileToPublic,
  mapProjectToCreatorProject,
} from "@/lib/creator-profile-mapper";
import { PROJECT_FULL_INCLUDE } from "@/lib/project-mapper";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isSupportedLocale, pickPageDict } from "@/lib/i18n";
import { pageDictionaries } from "@/lib/i18n/pages/creators";
import ProfilePageClient from "./components/ProfilePageClient";
import TrackingScripts from "@/components/TrackingScripts";
import { externalizeMedia } from "@/lib/media-externalize";

type PageParams = { username: string };

const AWARD_SELECTION_STATUSES = ["Award/Prize Winner", "Winner"];
const OFFICIAL_SELECTION_STATUSES = ["Selected", "Finalist", "Semi-Finalist", "Quarter-Finalist", "Nominee", "Honourable Mention"];

async function getCreator(username: string) {
  const profile = await prisma.creatorProfile.findUnique({ where: { username }, include: CREATOR_PROFILE_INCLUDE });
  if (!profile) return null;

  // Resolved once and used both for the whole-page gate below and for
  // per-field contact visibility (see mapCreatorProfileToPublic) — every
  // visitor needs a viewer context, not just non-"all" profiles. This is
  // the SSR page, so it's what actually ships in the initial HTML —
  // skipping this would bake unredacted private fields into the page
  // source for every visitor, regardless of what the client-side API
  // route (/api/v1/creators/[username]) correctly redacts afterward.
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  const viewer = await profileViewer(prisma, profile.userId, session?.user);
  if (!canViewCreatorProfile(profile.profileVisibility, viewer)) return null;

  const user = await prisma.user.findUniqueOrThrow({ where: { id: profile.userId } });
  // An account in its 7-day deletion period has no public profile.
  if ((user.suspended || user.deletionScheduledAt) && !viewer.isOwner) return null;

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

  return externalizeMedia({
    ...mapCreatorProfileToPublic(profile, user, stats, mappedProjects, viewer),
    tracking: {
      ga4MeasurementId: profile.ga4MeasurementId,
      metaPixelId: profile.metaPixelId,
      googleAdsId: profile.googleAdsId,
      customTrackingScript: profile.customTrackingScript,
    },
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<PageParams>;
}): Promise<Metadata> {
  const { username } = await params;
  const creator = await getCreator(username);
  if (!creator) {
    const cookieStore = await cookies();
    const localeCookie = cookieStore.get(LOCALE_COOKIE)?.value;
    const locale = isSupportedLocale(localeCookie) ? localeCookie! : DEFAULT_LOCALE;
    const t = pickPageDict(pageDictionaries, locale);
    return { title: t.metadata.notFoundTitle };
  }
  return {
    title: `${creator.name} — ${creator.designation} | BoxOfficeZone`,
    description: creator.bio.slice(0, 155) + "…",
  };
}

export default async function creatorProfilePage({
  params,
}: {
  params: Promise<PageParams>;
}) {
  const { username } = await params;
  const creator = await getCreator(username);
  if (!creator) notFound();
  const { tracking, ...profile } = creator;

  return (
    <div className="has-dark-hero">
      <TrackingScripts {...tracking} />
      <Navbar />
      <ProfilePageClient creator={profile} />
      <Footer />
    </div>
  );
}
