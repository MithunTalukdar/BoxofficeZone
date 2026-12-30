import { prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import {
  membershipPurchaseEmail,
  membershipCancellationRequestedEmail,
  membershipCancelledEmail,
  membershipCancellationRejectedEmail,
  membershipDowngradedEmail,
  membershipRenewalReminderEmail,
  membershipExpiredEmail,
} from "@/lib/email-templates";
import { createNotification } from "@/lib/notifications";
import { isNotificationCategoryEnabled, getNotificationEmail } from "@/lib/notification-preferences";
import { getSiteUrl } from "@/lib/site-url";
import { planLabel, fullCommitmentAmount, type PlanId, type Billing } from "@/lib/membership";
import { getMembershipPricing } from "@/lib/server/pricing";
import { buildInvoiceBufferForSubscription, invoiceNumberFor } from "@/lib/server/membership-invoice";
import { membershipBadgeHtml } from "@/lib/server/membership-badge-email";
import type { MembershipSubscription, User } from "@/generated/prisma/client";

const ROLE_LABEL = { creator: "Creator", organizer: "Organizer" } as const;

function fmtDate(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

function manageUrl(role: "creator" | "organizer") {
  return `${getSiteUrl()}/${role}-dashboard?section=upgrade`;
}

export async function sendMembershipPurchaseEmail(user: Pick<User, "id" | "name" | "email">, sub: MembershipSubscription) {
  const role = sub.role as "creator" | "organizer";
  const roleLabel = ROLE_LABEL[role];
  const planName = planLabel(sub.planId as PlanId);
  const amount = Number(sub.amount);
  // The stored `amount` is already net of any coupon — recompute the
  // pre-discount subtotal from the plan's list price so the discount shows
  // as its own line, same as the invoice PDF already does.
  const subtotal = fullCommitmentAmount(sub.planId as PlanId, sub.billing as Billing, await getMembershipPricing(role));
  const discountAmount = Math.round((subtotal - amount) * 100) / 100;
  const discountLines = sub.couponCode && discountAmount > 0 ? [{ label: `Coupon (${sub.couponCode})`, amount: discountAmount }] : undefined;
  const html = membershipPurchaseEmail({
    name: user.name,
    role: roleLabel,
    planName,
    billing: sub.billing as "monthly" | "annual",
    amount,
    subtotal,
    discountLines,
    paidVia: sub.paidVia as "wallet" | "razorpay" | "paypal",
    purchasedDateLabel: fmtDate(sub.purchasedAt),
    expiresDateLabel: fmtDate(sub.expiresAt),
    manageUrl: manageUrl(role),
    planBadgeHtml: await membershipBadgeHtml(sub.planId),
  });
  const invoicePdf = await buildInvoiceBufferForSubscription(user, sub);
  await sendEmail({
    to: user.email,
    subject: `Welcome to ${planName} — ${roleLabel} Membership Confirmed`,
    html,
    attachments: [{ filename: `${invoiceNumberFor(sub)}.pdf`, content: invoicePdf }],
  });
  await createNotification(prisma, {
    userId: user.id,
    source: "System",
    title: `${planName} Membership Active`,
    body: `Your ${roleLabel.toLowerCase()} account is now on the ${planName} plan, renewing ${fmtDate(sub.expiresAt)}.`,
    link: manageUrl(role),
    audience: role,
  });
}

export async function sendCancellationRequestedEmail(user: Pick<User, "id" | "name" | "email">, sub: MembershipSubscription) {
  const role = sub.role as "creator" | "organizer";
  const roleLabel = ROLE_LABEL[role];
  const planName = planLabel(sub.planId as PlanId);
  const html = membershipCancellationRequestedEmail({ name: user.name, role: roleLabel, planName, manageUrl: manageUrl(role) });
  await sendEmail({ to: user.email, subject: `${planName} Cancellation Request Received`, html });
  await createNotification(prisma, {
    userId: user.id,
    source: "System",
    title: "Cancellation Request Received",
    body: `Your request to cancel your ${planName} plan is pending admin review. Nothing has changed yet.`,
    link: manageUrl(role),
    audience: role,
  });
}

export async function sendMembershipCancelledEmail(
  user: Pick<User, "id" | "name" | "email">,
  sub: MembershipSubscription,
  opts: { refundAmount: number; walletCredit: number; newWalletBalance?: number | null; customMessage?: string },
) {
  const role = sub.role as "creator" | "organizer";
  const roleLabel = ROLE_LABEL[role];
  const planName = planLabel(sub.planId as PlanId);
  const html = membershipCancelledEmail({
    name: user.name,
    role: roleLabel,
    planName,
    billing: sub.billing as "monthly" | "annual",
    accessUntilLabel: fmtDate(sub.expiresAt),
    refundAmount: opts.refundAmount,
    walletCredit: opts.walletCredit,
    newWalletBalance: opts.newWalletBalance ?? null,
    customMessage: opts.customMessage,
    manageUrl: manageUrl(role),
  });
  await sendEmail({ to: user.email, subject: `${planName} Membership Cancelled`, html });
  await createNotification(prisma, {
    userId: user.id,
    source: "System",
    title: `${planName} Membership Cancelled`,
    body: opts.refundAmount > 0
      ? `Your ${planName} plan was cancelled and $${opts.refundAmount.toFixed(2)} was refunded to your bank account.`
      : opts.walletCredit > 0
        ? `Your ${planName} plan was cancelled and $${opts.walletCredit.toFixed(2)} was credited to your wallet.`
        : `Your ${planName} plan was cancelled and stays active until ${fmtDate(sub.expiresAt)}.`,
    link: manageUrl(role),
    audience: role,
  });
}

export async function sendMembershipCancellationRejectedEmail(
  user: Pick<User, "id" | "name" | "email">,
  sub: MembershipSubscription,
  reason: string,
  customMessage?: string,
) {
  const role = sub.role as "creator" | "organizer";
  const roleLabel = ROLE_LABEL[role];
  const planName = planLabel(sub.planId as PlanId);
  const html = membershipCancellationRejectedEmail({ name: user.name, role: roleLabel, planName, reason, customMessage, manageUrl: manageUrl(role) });
  await sendEmail({ to: user.email, subject: `${planName} Cancellation Request Declined`, html });
  await createNotification(prisma, {
    userId: user.id,
    source: "System",
    title: "Cancellation Request Declined",
    body: `Your request to cancel your ${planName} plan was declined: ${reason}. Your plan continues unchanged.`,
    link: manageUrl(role),
    audience: role,
  });
}

export async function sendMembershipDowngradedEmail(
  user: Pick<User, "id" | "name" | "email">,
  oldSub: MembershipSubscription,
  newSub: MembershipSubscription,
  opts: { refundAmount: number; walletCredit: number },
) {
  const role = newSub.role as "creator" | "organizer";
  const roleLabel = ROLE_LABEL[role];
  const oldPlanName = planLabel(oldSub.planId as PlanId);
  const newPlanName = planLabel(newSub.planId as PlanId);
  const html = membershipDowngradedEmail({
    name: user.name,
    role: roleLabel,
    oldPlanName,
    newPlanName,
    effectiveDateLabel: fmtDate(newSub.purchasedAt),
    refundAmount: opts.refundAmount,
    walletCredit: opts.walletCredit,
    manageUrl: manageUrl(role),
  });
  await sendEmail({ to: user.email, subject: `Membership Downgraded to ${newPlanName}`, html });
  await createNotification(prisma, {
    userId: user.id,
    source: "System",
    title: `Downgraded to ${newPlanName}`,
    body: `Your ${roleLabel.toLowerCase()} account moved from ${oldPlanName} to ${newPlanName}.`,
    link: manageUrl(role),
    audience: role,
  });
}

// Creator's toggle is "marketing_plans", organizer's is "marketing_plans_update"
// (see NotificationsPanel.tsx / OrgNotificationsPanel.tsx) — same feature,
// two independently-togglable category keys per dashboard.
function planExpiryCategory(role: "creator" | "organizer") {
  return role === "creator" ? "marketing_plans" : "marketing_plans_update";
}

export async function sendMembershipRenewalReminderEmail(
  user: Pick<User, "id" | "name" | "email">,
  sub: MembershipSubscription,
  daysLeft: number,
) {
  const role = sub.role as "creator" | "organizer";
  const roleLabel = ROLE_LABEL[role];
  const planName = planLabel(sub.planId as PlanId);
  const category = planExpiryCategory(role);

  await createNotification(prisma, {
    userId: user.id,
    source: "System",
    title: `${planName} expires in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`,
    body: `Renew before ${fmtDate(sub.expiresAt)} to keep your ${roleLabel.toLowerCase()} benefits.`,
    link: manageUrl(role),
    audience: role,
    category,
  });

  if (!(await isNotificationCategoryEnabled(prisma, user.id, role, category))) return;

  const html = membershipRenewalReminderEmail({
    name: user.name,
    role: roleLabel,
    planName,
    daysLeft,
    expiresDateLabel: fmtDate(sub.expiresAt),
    renewUrl: manageUrl(role),
    planBadgeHtml: await membershipBadgeHtml(sub.planId),
  });
  await sendEmail({
    to: (await getNotificationEmail(prisma, user.id, role)) ?? user.email,
    subject: `${planName} expires in ${daysLeft} day${daysLeft === 1 ? "" : "s"} — Renew Now`,
    html,
  });
}

export async function sendMembershipExpiredEmail(user: Pick<User, "id" | "name" | "email">, sub: MembershipSubscription) {
  const role = sub.role as "creator" | "organizer";
  const roleLabel = ROLE_LABEL[role];
  const planName = planLabel(sub.planId as PlanId);
  const category = planExpiryCategory(role);

  await createNotification(prisma, {
    userId: user.id,
    source: "System",
    title: `${planName} plan expired`,
    body: `Your ${roleLabel.toLowerCase()} account has moved to the Standard plan.`,
    link: manageUrl(role),
    audience: role,
    category,
  });

  if (!(await isNotificationCategoryEnabled(prisma, user.id, role, category))) return;

  const html = membershipExpiredEmail({
    name: user.name,
    role: roleLabel,
    planName,
    expiredDateLabel: fmtDate(sub.expiresAt),
    renewUrl: manageUrl(role),
    planBadgeHtml: await membershipBadgeHtml(sub.planId),
  });
  await sendEmail({
    to: (await getNotificationEmail(prisma, user.id, role)) ?? user.email,
    subject: `Your ${planName} plan has expired`,
    html,
  });
}
