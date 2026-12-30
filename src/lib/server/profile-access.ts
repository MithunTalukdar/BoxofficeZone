import type { PrismaClient } from "@/generated/prisma/client";

type Viewer = { id: string; hasOrganizerAccount?: boolean | null; suspended?: boolean | null };

// The invitation must belong to the same creator and the verified organizer.
export async function profileViewer(db: PrismaClient, creatorId: string, user?: Viewer) {
  const isOwner = user?.id === creatorId && !user.suspended;
  if (isOwner || !user?.hasOrganizerAccount || user.suspended) return { isOwner, isOrganizer: false };
  const invitation = await db.festivalInvite.findFirst({
    where: {
      creatorId, organizerId: user.id, status: "active",
      festival: { organizerId: user.id, suspended: false },
      project: { creatorId, suspended: false },
      organizer: { organizerProfile: { isVerified: true } },
    },
    select: { id: true },
  });
  return { isOwner, isOrganizer: !!invitation };
}
