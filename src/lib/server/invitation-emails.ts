import { sendEmail } from "@/lib/email";
import { invitationToSubmitEmail, judgeInvitationEmail, teamMemberInvitationEmail, judgeLoginReadyEmail, judgeAccessGrantedEmail, adminLoginReadyEmail, adminAccessGrantedEmail, adminRoleChangedEmail, adminAccessRevokedEmail, teamMemberLoginReadyEmail, teamMemberAccessGrantedEmail, creatorTeamMemberInvitationEmail, creatorTeamMemberLoginReadyEmail, creatorTeamMemberAccessGrantedEmail } from "@/lib/email-templates";
import { createNotification } from "@/lib/notifications";
import { isNotificationCategoryEnabled, getNotificationEmail } from "@/lib/notification-preferences";
import { getSiteUrl } from "@/lib/site-url";
import { prisma } from "@/lib/auth";
import type { FestivalInvite, Festival, Project, User, Judge, OrganizerTeamMember, OrganizerRole, CreatorTeamMember, CreatorRole } from "@/generated/prisma/client";

export async function sendInvitationToSubmit(params: {
  invite: FestivalInvite;
  festival: Pick<Festival, "name" | "slug">;
  project: Pick<Project, "id" | "title">;
  creator: Pick<User, "id" | "name" | "email">;
}) {
  const { invite, festival, project, creator } = params;
  const discountPercent = Number(invite.discountPercent);
  const submitUrl = `${getSiteUrl()}/festivals/${festival.slug}?submit=1&projectId=${project.id}`;

  await createNotification(prisma, {
    userId: creator.id,
    source: "Festival",
    title: "You've been invited to submit",
    body: `"${project.title}" has been invited to submit to ${festival.name} with a ${discountPercent}% discount.`,
    link: submitUrl,
    audience: "creator",
    category: "invitations",
  });

  if (!(await isNotificationCategoryEnabled(prisma, creator.id, "creator", "invitations"))) return;

  await sendEmail({
    to: (await getNotificationEmail(prisma, creator.id, "creator")) ?? creator.email,
    subject: `You're Invited — Submit "${project.title}" to ${festival.name}`,
    html: invitationToSubmitEmail({
      name: creator.name,
      projectTitle: project.title,
      festivalName: festival.name,
      discountPercent,
      submitUrl,
    }),
  });
}

export async function sendJudgeInvitation(params: {
  judge: Pick<Judge, "name" | "email" | "specialization">;
  festival: Pick<Festival, "name" | "slug">;
}) {
  const { judge, festival } = params;
  const festivalUrl = `${getSiteUrl()}/festivals/${festival.slug}`;

  await sendEmail({
    to: judge.email,
    subject: `You've Been Invited to Judge — ${festival.name}`,
    html: judgeInvitationEmail({
      name: judge.name,
      festivalName: festival.name,
      specialization: judge.specialization,
      festivalUrl,
    }),
  });
}

export async function sendJudgeLoginInvite(params: {
  judge: Pick<Judge, "name" | "email">;
  festival: Pick<Festival, "name" | "slug">;
  resetUrl: string;
}) {
  const { judge, festival, resetUrl } = params;
  const judgeDashboardUrl = `${getSiteUrl()}/festivals/${festival.slug}/login?intent=judge&redirect=${encodeURIComponent("/judge-dashboard")}`;

  await sendEmail({
    to: judge.email,
    subject: `Your Judge Login is Ready — ${festival.name}`,
    html: judgeLoginReadyEmail({ name: judge.name, email: judge.email, festivalName: festival.name, resetUrl, judgeDashboardUrl }),
  });
}

export async function sendJudgeAccessGranted(params: {
  judge: Pick<Judge, "name" | "email">;
  festival: Pick<Festival, "name">;
}) {
  const { judge, festival } = params;

  await sendEmail({
    to: judge.email,
    subject: `Judge Access Added — ${festival.name}`,
    html: judgeAccessGrantedEmail({ name: judge.name, festivalName: festival.name }),
  });
}

export async function sendAdminLoginInvite(params: {
  name: string;
  email: string;
  roleName: string | null;
  resetUrl: string;
}) {
  const { name, email, roleName, resetUrl } = params;
  const adminUrl = `${getSiteUrl()}/admin`;

  await sendEmail({
    to: email,
    subject: "Your BoxOfficeZone Admin Access is Ready",
    html: adminLoginReadyEmail({ name, email, roleName, resetUrl, adminUrl }),
  });
}

export async function sendAdminAccessGranted(params: { name: string; email: string; roleName: string | null }) {
  const { name, email, roleName } = params;
  await sendEmail({
    to: email,
    subject: "Admin Access Added — BoxOfficeZone",
    html: adminAccessGrantedEmail({ name, roleName }),
  });
}

export async function sendAdminRoleChanged(params: { name: string; email: string; roleName: string | null }) {
  const { name, email, roleName } = params;
  await sendEmail({
    to: email,
    subject: "Your Admin Role Was Updated — BoxOfficeZone",
    html: adminRoleChangedEmail({ name, roleName }),
  });
}

export async function sendAdminAccessRevoked(params: { name: string; email: string }) {
  const { name, email } = params;
  await sendEmail({
    to: email,
    subject: "Admin Access Revoked — BoxOfficeZone",
    html: adminAccessRevokedEmail({ name }),
  });
}

export async function sendTeamMemberInvitation(params: {
  teamMember: Pick<OrganizerTeamMember, "name" | "email">;
  role: Pick<OrganizerRole, "name">;
  festival: Pick<Festival, "name">;
}) {
  const { teamMember, role, festival } = params;

  await sendEmail({
    to: teamMember.email,
    subject: `You've Been Added to the Team — ${festival.name}`,
    html: teamMemberInvitationEmail({
      name: teamMember.name,
      roleName: role.name,
      festivalName: festival.name,
    }),
  });
}

export async function sendTeamMemberLoginInvite(params: {
  teamMember: Pick<OrganizerTeamMember, "name" | "email">;
  role: Pick<OrganizerRole, "name">;
  festival: Pick<Festival, "name" | "slug"> | null;
  resetUrl: string;
}) {
  const { teamMember, role, festival, resetUrl } = params;
  const teamDashboardUrl = festival
    ? `${getSiteUrl()}/festivals/${festival.slug}/login?intent=team&redirect=${encodeURIComponent("/organizer-dashboard")}`
    : `${getSiteUrl()}/organizer-dashboard`;

  await sendEmail({
    to: teamMember.email,
    subject: `Your Team Login is Ready — ${festival?.name ?? "BoxOfficeZone"}`,
    html: teamMemberLoginReadyEmail({
      name: teamMember.name,
      email: teamMember.email,
      roleName: role.name,
      festivalName: festival?.name ?? null,
      resetUrl,
      teamDashboardUrl,
    }),
  });
}

export async function sendTeamMemberAccessGranted(params: {
  teamMember: Pick<OrganizerTeamMember, "name" | "email">;
  role: Pick<OrganizerRole, "name">;
  festival: Pick<Festival, "name"> | null;
}) {
  const { teamMember, role, festival } = params;

  await sendEmail({
    to: teamMember.email,
    subject: `Team Access Added — ${festival?.name ?? "BoxOfficeZone"}`,
    html: teamMemberAccessGrantedEmail({ name: teamMember.name, roleName: role.name, festivalName: festival?.name ?? null }),
  });
}

// Where a creator's team members sign in — the creator's own branded login
// page when they have a public profile (mirrors an organizer's festival login
// page), otherwise straight to the dashboard.
export function getCreatorTeamLoginPath(creatorUsername: string | null) {
  return creatorUsername
    ? `/creators/${creatorUsername}/login?intent=team&redirect=${encodeURIComponent("/creator-dashboard")}`
    : "/creator-dashboard";
}

export async function sendCreatorTeamMemberInvitation(params: {
  teamMember: Pick<CreatorTeamMember, "name" | "email">;
  role: Pick<CreatorRole, "name">;
  creatorName: string;
}) {
  const { teamMember, role, creatorName } = params;

  await sendEmail({
    to: teamMember.email,
    subject: `You've Been Added to the Team — ${creatorName}`,
    html: creatorTeamMemberInvitationEmail({ name: teamMember.name, roleName: role.name, creatorName }),
  });
}

export async function sendCreatorTeamMemberLoginInvite(params: {
  teamMember: Pick<CreatorTeamMember, "name" | "email">;
  role: Pick<CreatorRole, "name">;
  creatorName: string;
  creatorUsername: string | null;
  resetUrl: string;
}) {
  const { teamMember, role, creatorName, creatorUsername, resetUrl } = params;

  await sendEmail({
    to: teamMember.email,
    subject: `Your Team Login is Ready — ${creatorName}`,
    html: creatorTeamMemberLoginReadyEmail({
      name: teamMember.name,
      email: teamMember.email,
      roleName: role.name,
      creatorName,
      resetUrl,
      teamDashboardUrl: `${getSiteUrl()}${getCreatorTeamLoginPath(creatorUsername)}`,
    }),
  });
}

export async function sendCreatorTeamMemberAccessGranted(params: {
  teamMember: Pick<CreatorTeamMember, "name" | "email">;
  role: Pick<CreatorRole, "name">;
  creatorName: string;
  creatorUsername: string | null;
}) {
  const { teamMember, role, creatorName, creatorUsername } = params;

  await sendEmail({
    to: teamMember.email,
    subject: `Team Access Added — ${creatorName}`,
    html: creatorTeamMemberAccessGrantedEmail({
      name: teamMember.name,
      roleName: role.name,
      creatorName,
      teamDashboardUrl: `${getSiteUrl()}${getCreatorTeamLoginPath(creatorUsername)}`,
    }),
  });
}
