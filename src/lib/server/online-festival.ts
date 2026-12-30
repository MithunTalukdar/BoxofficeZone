import { prisma } from "@/lib/auth";

// Manage Online Screening only applies to the organizer's online festival —
// not any physical/hybrid events they also run.
export async function getOnlineFestival(organizerId: string) {
  return prisma.festival.findFirst({
    where: { organizerId, eventMode: "online" },
    orderBy: { createdAt: "asc" },
  });
}
