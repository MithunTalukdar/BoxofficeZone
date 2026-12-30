import { prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { cartAbandonmentReminderEmail } from "@/lib/email-templates";
import { createNotification } from "@/lib/notifications";
import { isNotificationCategoryEnabled, getNotificationEmail } from "@/lib/notification-preferences";
import { getSiteUrl } from "@/lib/site-url";

const REMINDER_INTERVAL_MS = 24 * 60 * 60 * 1000;

// Hourly sweep: any SubmissionCartItem still sitting in a creator's cart
// 24h after it was added (or 24h since the last reminder) gets a fresh
// reminder email — repeats every 24h for as long as it stays in the cart,
// per the "Cart Reminders" notification setting. Rows are kept in sync with
// the real cart (localStorage, src/context/CartContext.tsx) via
// /api/v1/creator/cart-items on add/remove/checkout.
export async function runCartAbandonmentSweep() {
  const now = new Date();
  const cutoff = new Date(now.getTime() - REMINDER_INTERVAL_MS);

  const due = await prisma.submissionCartItem.findMany({
    where: {
      OR: [{ lastReminderAt: null, addedAt: { lte: cutoff } }, { lastReminderAt: { lte: cutoff } }],
    },
    include: { creator: { select: { id: true, name: true, email: true } } },
    orderBy: { creatorId: "asc" },
  });

  const byCreator = new Map<string, typeof due>();
  for (const row of due) {
    const list = byCreator.get(row.creatorId) ?? [];
    list.push(row);
    byCreator.set(row.creatorId, list);
  }

  const creatorsChecked = byCreator.size;
  let remindersSent = 0;

  for (const [creatorId, rows] of byCreator) {
    const creator = rows[0].creator;
    const rowIds = rows.map((r) => r.id);

    if (!(await isNotificationCategoryEnabled(prisma, creatorId, "creator", "cart_abandonment"))) {
      // Opted out — don't email, but still push the clock so we don't
      // re-check these same rows every hour until they're removed.
      await prisma.submissionCartItem.updateMany({ where: { id: { in: rowIds } }, data: { lastReminderAt: now } });
      continue;
    }

    const cartUrl = `${getSiteUrl()}/cart`;
    const to = (await getNotificationEmail(prisma, creatorId, "creator")) ?? creator.email;

    await sendEmail({
      to,
      subject: `You still have ${rows.length} project${rows.length === 1 ? "" : "s"} in your cart`,
      html: cartAbandonmentReminderEmail({
        name: creator.name,
        items: rows.map((r) => ({ festivalName: r.festivalName, projectTitle: r.projectTitle })),
        cartUrl,
      }),
    });

    await createNotification(prisma, {
      userId: creatorId,
      source: "System",
      title: `${rows.length} project${rows.length === 1 ? "" : "s"} still in your cart`,
      body: "Finish checkout whenever you're ready — nothing's been charged yet.",
      link: "/cart",
      audience: "creator",
      category: "cart_abandonment",
    });

    await prisma.submissionCartItem.updateMany({
      where: { id: { in: rowIds } },
      data: { lastReminderAt: now, reminderCount: { increment: 1 } },
    });
    remindersSent++;
  }

  return { creatorsChecked, remindersSent, itemsChecked: due.length };
}
