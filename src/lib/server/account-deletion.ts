import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { accountDeletionScheduledEmail, accountDeletedEmail, accountRecoveredEmail } from "@/lib/email-templates";
import { getSiteUrl } from "@/lib/site-url";
import { logActivity } from "@/lib/activity-log";
import { getAccountDeletionGraceDays } from "@/lib/server/protection-fee";

// Deleting an account is a two-step, undoable process: the account is locked and scheduled for
// permanent deletion after the Super Admin-configured recovery period (default 7 days), and an
// emailed link (valid until then) restores it.
export const ACCOUNT_DELETION_GRACE_DAYS = 7;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

const dateLabel = (d: Date) => d.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

type DeletionUser = { id: string; name: string; email: string; recoveryEmail: string | null };

async function sendToAccountAddresses(user: Pick<DeletionUser, "email" | "recoveryEmail">, subject: string, html: string) {
  await sendEmail({ to: user.email, subject, html });
  // The recovery email is a second chance to see this message — best effort only.
  if (user.recoveryEmail && user.recoveryEmail.toLowerCase() !== user.email.toLowerCase()) {
    await sendEmail({ to: user.recoveryEmail, subject, html }).catch((err) => console.error("Failed to send deletion notice to recovery email:", err));
  }
}

/**
 * Locks the account, signs it out everywhere and emails the recovery link. If that email can't be
 * sent the scheduling is undone — a deletion nobody can recover from must not be left pending.
 */
export async function scheduleAccountDeletion(user: DeletionUser) {
  const graceDays = await getAccountDeletionGraceDays(prisma);
  const token = randomBytes(32).toString("hex");
  const scheduledAt = new Date(Date.now() + graceDays * 24 * 60 * 60 * 1000);

  await prisma.user.update({ where: { id: user.id }, data: { deletionScheduledAt: scheduledAt, deletionRecoveryTokenHash: hashToken(token) } });

  const recoverUrl = `${getSiteUrl()}/account/recover?token=${token}`;
  try {
    await sendToAccountAddresses(
      user,
      "Your BoxOfficeZone account is scheduled for deletion",
      accountDeletionScheduledEmail({ name: user.name, recoverUrl, deleteOnLabel: dateLabel(scheduledAt), graceDays }),
    );
  } catch (err) {
    await prisma.user.update({ where: { id: user.id }, data: { deletionScheduledAt: null, deletionRecoveryTokenHash: null } });
    throw err;
  }

  // Only after the mail is out: end every session so the account is locked.
  await prisma.session.deleteMany({ where: { userId: user.id } });
  return { scheduledAt, graceDays };
}

/** Restores an account from the emailed link. Returns false for an unknown, used or expired link. */
export async function recoverAccount(token: string) {
  if (!/^[a-f0-9]{64}$/.test(token)) return false;
  const user = await prisma.user.findFirst({
    where: { deletionRecoveryTokenHash: hashToken(token), deletionScheduledAt: { gt: new Date() } },
    select: { id: true, name: true, email: true, recoveryEmail: true },
  });
  if (!user) return false;

  await prisma.user.update({ where: { id: user.id }, data: { deletionScheduledAt: null, deletionRecoveryTokenHash: null } });
  await logActivity(prisma, {
    action: "account.recover",
    actor: { id: user.id, role: "user", name: user.name, email: user.email },
    entityType: "User",
    entityId: user.id,
    summary: `${user.name || user.email} recovered their account before it was deleted.`,
  }).catch((err) => console.error("Failed to log account.recover:", err));
  await sendToAccountAddresses(user, "Your BoxOfficeZone account has been recovered", accountRecoveredEmail({ name: user.name })).catch((err) =>
    console.error("Failed to send account recovered email:", err),
  );
  return true;
}

/** Permanently deletes every account whose recovery period is up. Run daily. */
export async function runAccountPurgeSweep() {
  const graceDays = await getAccountDeletionGraceDays(prisma);
  const due = await prisma.user.findMany({
    where: { deletionScheduledAt: { lte: new Date() } },
    select: { id: true, name: true, email: true, recoveryEmail: true },
  });

  let deleted = 0;
  let skipped = 0;
  let failed = 0;
  for (const user of due) {
    try {
      const fresh = await prisma.user.findUnique({
        where: { id: user.id },
        select: { isAdmin: true, creatorWalletDebt: true, organizerWalletDebt: true, deletionScheduledAt: true },
      });
      if (!fresh?.deletionScheduledAt || fresh.deletionScheduledAt > new Date()) {
        skipped++;
        continue;
      }
      const liveFestivals = await prisma.festival.count({
        where: { organizerId: user.id, OR: [{ ticketOrders: { some: {} } }, { submissions: { some: {} } }] },
      });
      if (fresh.isAdmin || Number(fresh.creatorWalletDebt) > 0 || Number(fresh.organizerWalletDebt) > 0 || liveFestivals > 0) {
        skipped++;
        console.warn(`[account-purge] skipped ${user.id}: account is now admin, has wallet debt, or has live festival activity.`);
        continue;
      }
      await logActivity(prisma, {
        action: "account.delete",
        actor: { id: user.id, role: "user", name: user.name, email: user.email },
        entityType: "User",
        entityId: user.id,
        summary: `${user.name || user.email}'s account was permanently deleted after the configured recovery period (currently ${graceDays} days).`,
      }).catch((err) => console.error("Failed to log account.delete:", err));
      await prisma.user.delete({ where: { id: user.id } });
      deleted++;
      await sendToAccountAddresses(user, "Your BoxOfficeZone account has been deleted", accountDeletedEmail({ name: user.name })).catch((err) =>
        console.error("Failed to send account deleted email:", err),
      );
    } catch (err) {
      failed++;
      console.error(`[account-purge] couldn't delete ${user.id}:`, err);
    }
  }
  return { due: due.length, deleted, skipped, failed };
}
