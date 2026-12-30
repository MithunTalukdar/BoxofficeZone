import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { auth, prisma } from "@/lib/auth";
import { PROJECT_FULL_INCLUDE, mapDbProjectToPublicProject } from "@/lib/project-mapper";
import { resolveProjectFileAccess, canViewProjectListing } from "@/lib/server/project-file-access";
import { ownedVideoSigner } from "@/lib/server/video-assets";
import ProjectPageClient from "./components/ProjectPageClient";

async function findDbProject(slug: string) {
  const project = await prisma.project.findUnique({
    where: { slug },
    include: { ...PROJECT_FULL_INCLUDE, creator: { include: { creatorProfile: true } } },
  });
  if (!project) return null;

  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!canViewProjectListing(project, session?.user)) return null;

  const { creator, ...rest } = project;
  const mapped = mapDbProjectToPublicProject(rest, creator);

  const fileAccess = project.mainProjectUrl
    ? await resolveProjectFileAccess(prisma, project, session?.user as { id: string; hasOrganizerAccount?: boolean } | undefined)
    : "granted";

  // Page access is settled above, so this is where the player URLs get signed.
  const sign = await ownedVideoSigner([project.trailerUrl, project.mainProjectUrl]);

  return {
    ...mapped,
    trailerUrl: sign(project.trailerUrl, project.creatorId),
    filePrivacy: project.filePrivacy as "public" | "private" | "festival" | "password",
    downloadPermission: project.downloadPermission as "request" | "allow",
    fileAccess,
    mainProjectUrl: fileAccess === "granted" ? sign(project.mainProjectUrl, project.creatorId) : "",
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await findDbProject(slug);
  if (!project) return {};
  return {
    title: `${project.title} — BoxOfficeZone`,
    description:
      project.about ??
      `Explore ${project.title} by ${project.creatorName} — a ${project.category} from ${project.country}.`,
    openGraph: {
      title: project.title,
      description: project.about ?? "",
      images: project.coverImage ? [{ url: project.coverImage }] : undefined,
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await findDbProject(slug);
  if (!project) notFound();
  return <ProjectPageClient project={project} />;
}
