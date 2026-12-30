import { prisma } from "@/lib/auth";
import { daysRemaining } from "@/lib/membership";
import { sendMembershipRenewalReminderEmail, sendMembershipExpiredEmail } from "@/lib/server/membership-emails";

const REMINDER_THRESHOLDS = [7, 2, 1];

// Daily sweep: sends renewal-reminder emails at 7/2/1 days out (once each,
// tracked via `remindersSent` on the subscription row), and lapses any
// subscription whose `expiresAt` has already passed — reverting the user's
// membership tier to Free and sending the expiry notice.
export async function runMembershipReminderSweep() {
  const now = new Date();
  const active = await prisma.membershipSubscription.findMany({
    where: { status: "active" },
    include: { user: { select: { id: true, name: true, email: true } } },
  });

  let remindersSent = 0;
  let expired = 0;

  for (const sub of active) {
    const left = daysRemaining(sub.expiresAt, now);

    if (sub.expiresAt.getTime() <= now.getTime()) {
      await prisma.$transaction([
        prisma.membershipSubscription.update({ where: { id: sub.id }, data: { status: "expired" } }),
        prisma.user.update({
          where: { id: sub.userId },
          data: { [sub.role === "creator" ? "creatorMembership" : "organizerMembership"]: "free" },
        }),
        // Festival.membership is just a badge mirroring the organizer's
        // account plan (see syncOrganizerFestivalsMembership) — it needs the
        // same lapse-to-free treatment or festival cards keep showing a plan
        // the organizer no longer has.
        ...(sub.role === "organizer"
          ? [prisma.festival.updateMany({ where: { organizerId: sub.userId }, data: { membership: "free", membershipExpiresAt: null } })]
          : []),
      ]);
      await sendMembershipExpiredEmail(sub.user, sub);
      expired++;
      continue;
    }

    const threshold = REMINDER_THRESHOLDS.find((t) => t === left);
    if (threshold && !sub.remindersSent.includes(String(threshold))) {
      await sendMembershipRenewalReminderEmail(sub.user, sub, threshold);
      await prisma.membershipSubscription.update({
        where: { id: sub.id },
        data: { remindersSent: { push: String(threshold) } },
      });
      remindersSent++;
    }
  }

  return { checked: active.length, remindersSent, expired };
}
