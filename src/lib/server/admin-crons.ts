import { prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { adminAlertEmail } from "@/lib/email-templates";
import { kvGet, kvList, kvSet } from "@/lib/server/boz-store";
import { runTrashPurgeSweep } from "@/lib/server/trash";

/** 1. Inactive organizer reminders (30-day & 60-day thresholds). */
export async function runInactiveOrganizerReminderSweep() {
  const now = Date.now();
  const d30 = new Date(now - 30 * 86_400_000);
  const d60 = new Date(now - 60 * 86_400_000);

  const organizers = await prisma.user.findMany({
    where: {
      hasOrganizerAccount: true,
      suspended: false,
      deletionScheduledAt: null,
      updatedAt: { lte: d30 },
    },
    select: { id: true, name: true, email: true, updatedAt: true },
    take: 100,
  });

  let sent = 0;
  for (const org of organizers) {
    const bucket = org.updatedAt <= d60 ? "60d" : "30d";
    const key = `inactive-org:${org.id}:${bucket}`;
    const already = await kvGet<string>("cron-dedupe", key);
    if (already) continue;

    await sendEmail({
      to: org.email,
      subject: `We miss your festival on BoxOfficeZone (${bucket} check-in)`,
      html: adminAlertEmail({
        title: `Time to check on your festival hub`,
        body: `Hi ${org.name || "Organizer"}, it has been over ${bucket === "60d" ? "60" : "30"} days since your last update. Review your deadlines, tickets, and submissions to keep creators engaged.`,
      }),
    }).catch(() => {});
    await kvSet("cron-dedupe", key, new Date().toISOString(), 45 * 86_400_000);
    sent++;
  }
  return { checked: organizers.length, sent };
}

/** 2. Expired festival auto-archive sweep (safely marks ended editions closed without deleting data). */
export async function runExpiredFestivalArchiveSweep() {
  const cutoff = new Date(Date.now() - 7 * 86_400_000);
  const res = await prisma.festival.updateMany({
    where: {
      visibility: "public",
      eventEndDate: { lt: cutoff },
      badge: { not: "CLOSED" },
    },
    data: { badge: "CLOSED" },
  });
  return { closed: res.count };
}

/** 3. Daily temp/expired token & 30-day trash cleanup. */
export async function runDailyCleanupSweep() {
  const expiredVerifications = await prisma.verification.deleteMany({
    where: {
      expiresAt: { lte: new Date() },
      NOT: { identifier: { startsWith: "boz-kv:trash" } },
    },
  });
  const trash = await runTrashPurgeSweep();
  return { expiredTokensRemoved: expiredVerifications.count, trash };
}

/** 4. Daily payment & refund reconciliation summary snapshot. */
export async function runPaymentReconciliationSweep() {
  const since = new Date(Date.now() - 24 * 3600_000);
  const [orders, refunds, wsPending] = await Promise.all([
    prisma.ticketOrder.count({ where: { createdAt: { gte: since }, status: "Confirmed" } }),
    prisma.refundRequest.count({ where: { status: "pending" } }),
    prisma.workshopBooking.count({ where: { status: "pending_payment" } }),
  ]);
  const snapshot = {
    checkedAt: new Date().toISOString(),
    confirmedTicketOrders24h: orders,
    pendingRefundRequests: refunds,
    pendingWorkshopPayments: wsPending,
  };
  await kvSet("reconciliation", snapshot.checkedAt.slice(0, 10), snapshot, 90 * 86_400_000);
  return snapshot;
}

export type BulkEmailJob = {
  id: string;
  subject: string;
  body: string;
  recipients: string[];
  sentCount: number;
  status: "queued" | "sent";
  createdAt: string;
};

/** 5. Bounded bulk email queue sender (25 messages per tick). */
export async function runBulkEmailQueueSweep() {
  const jobs = await kvList<BulkEmailJob>("bulk-email", 20);
  let emailsSent = 0;
  let jobsCompleted = 0;

  for (const row of jobs) {
    const job = row.value;
    if (job.status !== "queued") continue;
    const batch = job.recipients.slice(job.sentCount, job.sentCount + 25);
    for (const email of batch) {
      await sendEmail({
        to: email,
        subject: job.subject,
        html: adminAlertEmail({ title: job.subject, body: job.body }),
      }).catch(() => {});
      emailsSent++;
    }
    const nextSent = job.sentCount + batch.length;
    const done = nextSent >= job.recipients.length;
    await kvSet("bulk-email", row.key, {
      ...job,
      sentCount: nextSent,
      status: done ? "sent" : "queued",
    });
    if (done) jobsCompleted++;
  }
  return { jobsChecked: jobs.length, jobsCompleted, emailsSent };
}
