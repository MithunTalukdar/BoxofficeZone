import { headers, cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { auth, prisma } from "@/lib/auth";
import { getActiveContext, hasTeamSelection, singleOrganizerMembership, ACTING_CONTEXT_COOKIE, type ActingContext } from "@/lib/acting-context";
import { normalizePermissions } from "@/lib/organizer-roles";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "You must be signed in." } }, { status: 401 });
  }

  let context: ActingContext | null = await getActiveContext(session.user.id);

  if (!context && await hasTeamSelection()) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "Please select an active workspace." } }, { status: 403 });
  }
  if (!context && !session.user.hasOrganizerAccount) {
    const member = await singleOrganizerMembership(session.user.id);
    if (member) {
      context = { type: "organizer-team", organizerId: member.organizerId, teamMemberId: member.id, permissions: normalizePermissions(member.role.permissions), roleName: member.role.name };
    }
  }

  // The creator workspace a creator-team member is acting in — shown in the
  // dashboard so they always know whose data they're looking at.
  if (context?.type === "creator-team") {
    const owner = await prisma.user.findUnique({ where: { id: context.creatorId }, select: { name: true } });
    return NextResponse.json({ data: { ...context, creatorName: owner?.name ?? null } });
  }

  return NextResponse.json({ data: context });
}

const bodySchema = z.object({
  type: z.enum(["creator", "creator-team", "organizer-owner", "organizer-team", "judge", "admin"]),
  teamMemberId: z.string().optional(),
  judgeId: z.string().optional(),
});

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "You must be signed in." } }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid request body." } }, { status: 400 });
  }

  const userId = session.user.id;
  const user = session.user;
  const store = await cookies();

  let redirect = "/creator-dashboard";
  let stored: unknown;

  if (parsed.data.type === "creator") {
    stored = { type: "creator" };
    redirect = "/creator-dashboard";
  } else if (parsed.data.type === "creator-team") {
    if (!parsed.data.teamMemberId) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "teamMemberId is required." } }, { status: 400 });
    }
    const member = await prisma.creatorTeamMember.findFirst({ where: { id: parsed.data.teamMemberId, userId, status: "active", creator: { suspended: false, deletionScheduledAt: null } }, include: { role: true } });
    if (!member || member.role.creatorId !== member.creatorId) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Team membership not found." } }, { status: 404 });
    }
    stored = { type: "creator-team", teamMemberId: member.id };
    redirect = "/creator-dashboard";
  } else if (parsed.data.type === "organizer-owner") {
    if (!user.hasOrganizerAccount) {
      return NextResponse.json({ error: { code: "FORBIDDEN", message: "This account doesn't own an organizer workspace." } }, { status: 403 });
    }
    stored = { type: "organizer-owner" };
    redirect = "/organizer-dashboard";
  } else if (parsed.data.type === "organizer-team") {
    if (!parsed.data.teamMemberId) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "teamMemberId is required." } }, { status: 400 });
    }
    const member = await prisma.organizerTeamMember.findFirst({ where: { id: parsed.data.teamMemberId, userId, status: "active", organizer: { suspended: false, deletionScheduledAt: null } }, include: { role: true } });
    if (!member || member.role.organizerId !== member.organizerId) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Team membership not found." } }, { status: 404 });
    }
    stored = { type: "organizer-team", teamMemberId: member.id };
    redirect = "/organizer-dashboard";
  } else if (parsed.data.type === "judge") {
    if (!parsed.data.judgeId) {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "judgeId is required." } }, { status: 400 });
    }
    const judge = await prisma.judge.findFirst({ where: { id: parsed.data.judgeId, userId, isActive: true } });
    if (!judge) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Judge role not found." } }, { status: 404 });
    }
    stored = { type: "judge", judgeId: judge.id };
    redirect = "/judge-dashboard";
  } else if (parsed.data.type === "admin") {
    if (!user.isAdmin) {
      return NextResponse.json({ error: { code: "FORBIDDEN", message: "This account doesn't have admin access." } }, { status: 403 });
    }
    stored = { type: "admin" };
    redirect = "/admin";
  }

  store.set(ACTING_CONTEXT_COOKIE, JSON.stringify(stored), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  });

  return NextResponse.json({ data: { redirect } });
}
