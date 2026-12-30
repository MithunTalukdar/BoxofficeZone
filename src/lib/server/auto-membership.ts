import { prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { membershipGiftEmail } from "@/lib/email-templates";
import { membershipBadgeHtml } from "@/lib/server/membership-badge-email";
import { createNotification } from "@/lib/notifications";
import { getSiteUrl } from "@/lib/site-url";
import { logActivity } from "@/lib/activity-log";
import { planLabel, type MembershipRole, type PlanId, type Billing } from "@/lib/membership";
import type { AutoMembershipSetting, User } from "@/generated/prisma/client";

export type AutoMembershipDuration = "monthly" | "annual" | "custom";

const ROLE_LABEL: Record<MembershipRole, string> = { creator: "Creator", organizer: "Organizer" };

export const DEFAULT_EMAIL_SUBJECT = "A gift from BoxOfficeZone — {{planName}} membership, on us!";
export const DEFAULT_EMAIL_BODY =
  "Hi {{name}},\n\nAs a welcome gift for joining BoxOfficeZone during {{campaignName}}, we're upgrading your {{roleLabel}} account to {{planName}} — completely free, no strings attached.\n\nYour complimentary membership is active until {{expiresDate}}. Enjoy everything {{planName}} has to offer!\n\n— The BoxOfficeZone Team";

export async function getAutoMembershipSetting(): Promise<AutoMembershipSetting | null> {
  return prisma.autoMembershipSetting.findUnique({ where: { id: "singleton" } });
}

export async function upsertAutoMembershipSetting(input: {
  isActive: boolean;
  campaignName: string;
  startDate: Date;
  endDate: Date;
  targetCreator: boolean;
  targetOrganizer: boolean;
  planId: Exclude<PlanId, "free">;
  durationType: AutoMembershipDuration;
  durationDays?: number | null;
  emailSubject: string;
  emailBody: string;
}) {
  const data = {
    isActive: input.isActive,
    campaignName: input.campaignName,
    startDate: input.startDate,
    endDate: input.endDate,
    targetCreator: input.targetCreator,
    targetOrganizer: input.targetOrganizer,
    planId: input.planId,
    durationType: input.durationType,
    durationDays: input.durationType === "custom" ? (input.durationDays ?? null) : null,
    emailSubject: input.emailSubject,
    emailBody: input.emailBody,
  };
  return prisma.autoMembershipSetting.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", ...data },
    update: data,
  });
}

function targetRoles(setting: AutoMembershipSetting): MembershipRole[] {
  const roles: MembershipRole[] = [];
  if (setting.targetCreator) roles.push("creator");
  if (setting.targetOrganizer) roles.push("organizer");
  return roles;
}

function computeGiftExpiry(now: Date, setting: AutoMembershipSetting): Date {
  const expires = new Date(now);
  if (setting.durationType === "annual") {
    expires.setFullYear(expires.getFullYear() + 1);
  } else if (setting.durationType === "custom") {
    expires.setDate(expires.getDate() + (setting.durationDays ?? 30));
  } else {
    expires.setMonth(expires.getMonth() + 1);
  }
  return expires;
}

function renderTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => vars[key] ?? match);
}

function fmtDate(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

function membershipField(role: MembershipRole) {
  return role === "creator" ? "creatorMembership" : "organizerMembership";
}

async function syncOrganizerFestivalsMembership(organizerId: string, role: MembershipRole, planId: PlanId, expiresAt: Date | null) {
  if (role !== "organizer") return;
  await prisma.festival.updateMany({
    where: { organizerId },
    data: { membership: planId, membershipExpiresAt: expiresAt },
  });
}

function manageUrl(role: MembershipRole) {
  return `${getSiteUrl()}/${role}-dashboard?section=upgrade`;
}

// Grants this campaign's gift plan to a single user for a single role,
// idempotently — the (settingId, userId, role) unique constraint on
// AutoMembershipGrant is the real race guard; this pre-check just avoids an
// unnecessary transaction on the common "already granted" path.
async function grantToUser(setting: AutoMembershipSetting, user: Pick<User, "id" | "name" | "email">, role: MembershipRole) {
  const already = await prisma.autoMembershipGrant.findUnique({
    where: { settingId_userId_role: { settingId: setting.id, userId: user.id, role } },
  });
  if (already) return;

  const now = new Date();
  const planId = setting.planId as PlanId;
  const expiresAt = computeGiftExpiry(now, setting);
  const billing: Billing = setting.durationType === "annual" ? "annual" : "monthly";

  try {
    await prisma.$transaction(async (tx) => {
      const sub = await tx.membershipSubscription.create({
        data: {
          userId: user.id,
          role,
          planId,
          billing,
          paidVia: "admin",
          amount: 0,
          purchasedAt: now,
          expiresAt,
        },
      });
      await tx.user.update({ where: { id: user.id }, data: { [membershipField(role)]: planId } });
      await tx.autoMembershipGrant.create({
        data: { settingId: setting.id, userId: user.id, role, planId, subscriptionId: sub.id },
      });
      return sub;
    });

    await syncOrganizerFestivalsMembership(user.id, role, planId, expiresAt);

    const planName = planLabel(planId);
    const vars = {
      name: user.name,
      roleLabel: ROLE_LABEL[role],
      planName,
      campaignName: setting.campaignName || "our launch celebration",
      expiresDate: fmtDate(expiresAt),
    };
    const subject = renderTemplate(setting.emailSubject, vars);
    const bodyText = renderTemplate(setting.emailBody, vars);
    const html = membershipGiftEmail({ bodyText, planName, expiresDateLabel: fmtDate(expiresAt), manageUrl: manageUrl(role), planBadgeHtml: await membershipBadgeHtml(planId) });
    await sendEmail({ to: user.email, subject, html });

    await createNotification(prisma, {
      userId: user.id,
      source: "System",
      title: `${planName} Membership Gifted`,
      body: `You've received a complimentary ${planName} ${ROLE_LABEL[role].toLowerCase()} membership, active until ${fmtDate(expiresAt)}.`,
      link: manageUrl(role),
      audience: role,
    });

    await logActivity(prisma, {
      action: "auto_membership.granted",
      actor: { id: null, role: "system" },
      entityType: "User",
      entityId: user.id,
      summary: `${user.name || user.email} received a gifted ${planName} ${role} membership from the "${setting.campaignName || "auto membership"}" campaign.`,
      metadata: { settingId: setting.id, role, planId, expiresAt: expiresAt.toISOString() },
    }).catch((err) => console.error("Failed to log auto_membership.granted:", err));
  } catch (err) {
    // Unique constraint race (concurrent grant attempts) is expected and
    // harmless; anything else should surface.
    const code = (err as { code?: string } | null)?.code;
    if (code !== "P2002") throw err;
  }
}

// Checks a single user against the active campaign and grants if eligible —
// called right after signup and after switching into the organizer role, so
// most users get their gift instantly instead of waiting for the sweep.
export async function checkAndGrantForUser(userId: string): Promise<void> {
  const setting = await getAutoMembershipSetting();
  if (!setting || !setting.isActive) return;

  const now = new Date();
  if (now < setting.startDate || now > setting.endDate) return;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });
  if (!user) return;
  if (user.createdAt < setting.startDate || user.createdAt > setting.endDate) return;

  const role = user.role as MembershipRole;
  if (!targetRoles(setting).includes(role)) return;

  await grantToUser(setting, user, role);
}

// Safety-net sweep — catches anyone the instant-grant hooks missed (e.g. the
// admin turned the campaign on after some eligible users had already
// joined, or a role change happened through a path other than the
// account/role switch endpoint). Cheap to run frequently since the
// "already granted" check short-circuits everyone who doesn't need it.
export async function runAutoMembershipSweep(): Promise<{ checked: number; granted: number }> {
  const setting = await getAutoMembershipSetting();
  if (!setting || !setting.isActive) return { checked: 0, granted: 0 };

  const now = new Date();
  if (now < setting.startDate) return { checked: 0, granted: 0 };

  const roles = targetRoles(setting);
  if (roles.length === 0) return { checked: 0, granted: 0 };

  const windowEnd = setting.endDate < now ? setting.endDate : now;
  const candidates = await prisma.user.findMany({
    where: {
      createdAt: { gte: setting.startDate, lte: windowEnd },
      role: { in: roles },
      autoMembershipGrants: { none: { settingId: setting.id } },
    },
    select: { id: true, name: true, email: true, role: true },
  });

  let granted = 0;
  for (const user of candidates) {
    await grantToUser(setting, user, user.role as MembershipRole);
    granted += 1;
  }
  return { checked: candidates.length, granted };
}

export async function listRecentAutoMembershipGrants(limit = 50) {
  return prisma.autoMembershipGrant.findMany({
    orderBy: { grantedAt: "desc" },
    take: limit,
    include: { user: { select: { id: true, name: true, email: true } } },
  });
}
