import type { PrismaClient, Prisma } from "@/generated/prisma/client";

type Client = PrismaClient | Prisma.TransactionClient;

export type ProjectFileAccess = "granted" | "password_required" | "denied";

// Gates the embedded screener on a project's public page per its
// `filePrivacy` setting: the owner always gets in; "festival" additionally
// admits organizer accounts that have a submission for this project
// (mirrors the organizerId check used throughout the download-request flow,
// see src/lib/organizer-auth.ts); "password" defers to a separate
// password-verification endpoint instead of resolving here.
export async function resolveProjectFileAccess(
  client: Client,
  project: { id: string; creatorId: string; filePrivacy: string },
  viewer: { id: string; hasOrganizerAccount?: boolean | null } | null | undefined,
): Promise<ProjectFileAccess> {
  if (viewer?.id === project.creatorId) return "granted";

  switch (project.filePrivacy) {
    case "private":
      return "denied";
    case "festival": {
      if (!viewer?.hasOrganizerAccount) return "denied";
      const submission = await client.submission.findFirst({
        where: { projectId: project.id, organizerId: viewer.id, submissionStatus: { not: "Withdrawn" } },
        select: { id: true },
      });
      return submission ? "granted" : "denied";
    }
    case "password":
      return "password_required";
    case "public":
      return "granted";
    default:
      return "denied";
  }
}

export function canViewProjectListing(
  project: { creatorId: string; visibility: string; suspended: boolean; creator: { suspended: boolean; deletionScheduledAt: Date | null } },
  user?: { id: string; role?: string | null; suspended?: boolean | null },
) {
  if (user?.suspended) return false;
  if (user?.id === project.creatorId) return true;
  return user?.role !== "creator" && project.visibility === "public" && !project.suspended &&
    !project.creator.suspended && !project.creator.deletionScheduledAt;
}

export function submissionMediaAccess(
  project: { suspended: boolean; filePrivacy: string },
  submissionStatus: string,
  approval?: string | null,
): ProjectFileAccess {
  if (project.suspended || submissionStatus === "Withdrawn") return "denied";
  if (approval === "Approved") return "granted";
  if (project.filePrivacy === "password") return "password_required";
  return ["public", "festival"].includes(project.filePrivacy) ? "granted" : "denied";
}
