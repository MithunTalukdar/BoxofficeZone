import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerMailOwner, getOrganizerFestival } from "@/lib/organizer-auth";

export async function GET() {
  const { session, error } = await requireOrganizerMailOwner();
  if (error) return error;

  const organizerId = session!.user.id;
  const festival = await getOrganizerFestival(organizerId);

  const [judges, teamMembers, projects] = await Promise.all([
    festival
      ? prisma.judge.findMany({
          where: { festivalId: festival.id },
          include: { submissions: { select: { project: { select: { title: true } } } } },
          orderBy: { invitedAt: "asc" },
        })
      : Promise.resolve([]),
    prisma.organizerTeamMember.findMany({
      where: { organizerId },
      include: { role: { select: { id: true, name: true } } },
      orderBy: { createdAt: "asc" },
    }),
    festival
      ? prisma.project.findMany({
          where: { submissions: { some: { festivalId: festival.id } } },
          select: { title: true },
          distinct: ["title"],
          take: 50,
          orderBy: { title: "asc" },
        })
      : Promise.resolve([]),
  ]);

  const judgeRecipients = judges.map((j) => ({
    id: j.id,
    name: j.name,
    email: j.email,
    role: j.specialization,
    status: j.isActive ? "active" : "suspended",
    assignedProjects: Array.from(new Set(j.submissions.map((s) => s.project.title))),
  }));

  const roleGroupsByRoleId = new Map<string, { roleId: string; roleName: string; recipients: typeof judgeRecipients }>();
  for (const m of teamMembers) {
    if (!roleGroupsByRoleId.has(m.roleId)) {
      roleGroupsByRoleId.set(m.roleId, { roleId: m.roleId, roleName: m.role.name, recipients: [] });
    }
    roleGroupsByRoleId.get(m.roleId)!.recipients.push({
      id: m.id,
      name: m.name,
      email: m.email,
      role: m.role.name,
      status: m.status,
      assignedProjects: [],
    });
  }

  return NextResponse.json({
    data: {
      festivalName: festival?.name ?? null,
      festivalYear: String((festival?.eventStartDate ?? new Date()).getFullYear()),
      judges: judgeRecipients,
      roleGroups: Array.from(roleGroupsByRoleId.values()),
      projects: projects.map((p) => p.title),
    },
  });
}
