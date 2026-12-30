import { prisma } from "@/lib/auth";

// Find-or-create the organizer's payout settings row — mirrors
// ensureProfile() in src/app/api/v1/organizer/profile/route.ts. Defaults:
// preference "monthly", method null (nothing saved yet).
export async function ensurePayoutSettings(userId: string) {
  const existing = await prisma.organizerPayoutSettings.findUnique({ where: { userId } });
  if (existing) return existing;
  return prisma.organizerPayoutSettings.create({ data: { userId } });
}
