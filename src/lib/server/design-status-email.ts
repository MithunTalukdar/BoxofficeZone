import { prisma } from "@/lib/auth";
import { sendEmail, type EmailProvider } from "@/lib/email";
import { adminAlertEmail } from "@/lib/email-templates";
import { ACTIVE_ACCOUNT } from "@/lib/account-active";

// Keep retries within the provider's 24-hour deduplication window.
// Claim rows individually so multiple Node workers can run this sweep.
export async function deliverDesignUpdates(send: EmailProvider = sendEmail, now = new Date()) {
  const due = await prisma.designStatusEmail.findMany({
    where: {
      deliveredAt: null, nextAttemptAt: { lte: now }, attempts: { lt: 6 },
      OR: [{ attempts: 0 }, { createdAt: { gt: new Date(now.getTime() - 23 * 3600000) } }],
      request: { requester: ACTIVE_ACCOUNT },
    },
    select: { id: true, attempts: true, status: true, request: { select: {
      requester: { select: { email: true } },
    } } },
    orderBy: { nextAttemptAt: "asc" },
    take: 25,
  });
  let delivered = 0;
  for (const job of due) {
    const claim = await prisma.designStatusEmail.updateMany({
      where: { id: job.id, attempts: job.attempts, deliveredAt: null, nextAttemptAt: { lte: now } },
      data: { attempts: { increment: 1 }, nextAttemptAt: new Date(now.getTime() + 300000 * 2 ** job.attempts) },
    });
    if (!claim.count) continue;
    const title = "Design request update";
    const body = "Your design request is now " + job.status + ". Open Design Services in your dashboard to review it.";
    try {
      await send({
        to: job.request.requester.email,
        subject: title,
        text: body,
        html: adminAlertEmail({ title, body }),
        idempotencyKey: "design-status/" + job.id,
      });
      await prisma.designStatusEmail.update({ where: { id: job.id }, data: { deliveredAt: now } });
      delivered++;
    } catch {
      // Leave the row pending. The next run uses the same delivery key.
    }
  }
  return delivered;
}
