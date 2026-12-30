import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { creatorPermissionsWithin, creatorTeamMemberLimit, normalizeCreatorPermissions } from "@/lib/creator-roles";
import { sendCreatorTeamMemberInvitation } from "@/lib/server/invitation-emails";
import { getCreatorWorkspace, provisionCreatorTeamMemberLogin } from "@/lib/server/creator-team-member-login";

export async function GET() {
  const { creatorId, creator, error } = await requireCreatorAccess("team", "view");
  if (error) return error;

  const teamMembers = await prisma.creatorTeamMember.findMany({
    where: { creatorId: creatorId! },
    include: { role: { select: { id: true, name: true } } },
    orderBy: { createdAt: "asc" },
  });

  // `limit` is null for unlimited (Pro/Premium) — the panel uses it to show usage
  // and to disable "Add" once a Standard creator has used their one seat.
  return NextResponse.json({
    data: teamMembers.map((m) => ({ ...m, hasLogin: !!m.userId })),
    meta: { limit: creatorTeamMemberLimit(creator!.creatorMembership), used: teamMembers.length },
  });
}

const bodySchema = z.object({
  name: z.string().trim().min(1),
  email: z.string().trim().email(),
  roleId: z.string().min(1),
});

export async function POST(request: Request) {
  const { creatorId, creator, permissions, isTeamMember, error } = await requireCreatorAccess("team", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const role = await prisma.creatorRole.findUnique({ where: { id: parsed.data.roleId } });
  if (!role || role.creatorId !== creatorId) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Role not found." } }, { status: 404 });
  }

  // A team member can only hand out access they already hold themselves.
  if (isTeamMember && !creatorPermissionsWithin(permissions!, normalizeCreatorPermissions(role.permissions))) {
    return NextResponse.json({ error: { code: "FORBIDDEN", message: "You can't assign a role with more access than your own." } }, { status: 403 });
  }

  const workspace = await getCreatorWorkspace(creatorId!);
  if (!workspace) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Creator account not found." } }, { status: 404 });
  }

  const owner = await prisma.user.findUnique({ where: { id: creatorId! }, select: { email: true } });
  if (owner?.email.toLowerCase() === parsed.data.email.toLowerCase()) {
    return NextResponse.json({ error: { code: "EMAIL_TAKEN", message: "That's the account owner's email — the owner already has full access." } }, { status: 409 });
  }

  const limit = creatorTeamMemberLimit(creator!.creatorMembership);
  if (limit !== null && (await prisma.creatorTeamMember.count({ where: { creatorId: creatorId! } })) >= limit) {
    return NextResponse.json(
      { error: { code: "TEAM_LIMIT_REACHED", message: "The Standard plan includes 1 team member. Upgrade to Pro or Premium to add unlimited team members." } },
      { status: 403 },
    );
  }

  const existing = await prisma.creatorTeamMember.findFirst({
    where: { creatorId: creatorId!, email: { equals: parsed.data.email, mode: "insensitive" } },
  });
  if (existing) {
    return NextResponse.json({ error: { code: "EMAIL_TAKEN", message: "A team member with this email already exists." } }, { status: 409 });
  }

  const teamMember = await prisma.creatorTeamMember.create({
    data: {
      creatorId: creatorId!,
      roleId: role.id,
      name: parsed.data.name,
      email: parsed.data.email,
      status: "invited",
    },
    include: { role: { select: { id: true, name: true } } },
  });

  sendCreatorTeamMemberInvitation({ teamMember, role, creatorName: workspace.name }).catch((err) =>
    console.error("Failed to send creator team member invitation email", err),
  );

  const provisioned = await provisionCreatorTeamMemberLogin(teamMember, role, workspace).catch((err) => {
    console.error("Failed to auto-provision creator team member login", err);
    return null;
  });

  return NextResponse.json({ data: { ...teamMember, hasLogin: !!provisioned } }, { status: 201 });
}
