import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth, prisma } from "@/lib/auth";

export type AccountRole =
  | { type: "creator" }
  | { type: "creator-team"; teamMemberId: string; creatorId: string; creatorName: string; creatorUsername: string | null; roleName: string }
  | { type: "organizer-owner" }
  | { type: "organizer-team"; teamMemberId: string; organizerName: string; roleName: string }
  | { type: "judge"; judgeId: string; festivalId: string; festivalName: string; specialization: string }
  | { type: "admin" };

// Aggregates every role this account holds, for the /account role switcher.
export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "You must be signed in." } }, { status: 401 });
  }

  const user = session.user;
  const roles: AccountRole[] = [{ type: "creator" }];

  if (user.hasOrganizerAccount) {
    roles.push({ type: "organizer-owner" });
  }

  const creatorTeamMemberships = await prisma.creatorTeamMember.findMany({
    where: { userId: session.user.id, status: "active" },
    include: {
      role: { select: { name: true } },
      creator: { select: { id: true, name: true, creatorProfile: { select: { username: true } } } },
    },
  });
  for (const m of creatorTeamMemberships) {
    roles.push({
      type: "creator-team",
      teamMemberId: m.id,
      creatorId: m.creator.id,
      creatorName: m.creator.name,
      creatorUsername: m.creator.creatorProfile?.username ?? null,
      roleName: m.role.name,
    });
  }

  const teamMemberships = await prisma.organizerTeamMember.findMany({
    where: { userId: session.user.id, status: "active" },
    include: { role: { select: { name: true } }, organizer: { select: { name: true } } },
  });
  for (const m of teamMemberships) {
    roles.push({ type: "organizer-team", teamMemberId: m.id, organizerName: m.organizer.name, roleName: m.role.name });
  }

  const judgeLinks = await prisma.judge.findMany({
    where: { userId: session.user.id, isActive: true },
    include: { festival: { select: { id: true, name: true } } },
  });
  for (const j of judgeLinks) {
    roles.push({ type: "judge", judgeId: j.id, festivalId: j.festival.id, festivalName: j.festival.name, specialization: j.specialization });
  }

  if (user.isAdmin) {
    roles.push({ type: "admin" });
  }

  return NextResponse.json({ data: roles });
}
