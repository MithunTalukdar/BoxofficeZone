import { prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { discountCodeRedeemedEmail } from "@/lib/email-templates";
import { createNotification } from "@/lib/notifications";
import { isNotificationCategoryEnabled, getNotificationEmail } from "@/lib/notification-preferences";
import { getSiteUrl } from "@/lib/site-url";

export async function notifyDiscountCodeRedeemed(params: {
  organizer: { id: string; name: string; email: string };
  code: string;
  type: string; // "percentage" | "fixed"
  value: number;
  isWaiver: boolean;
  redeemerName: string;
  context: string;
  festivalName: string;
}) {
  const { organizer, code, type, value, isWaiver, redeemerName, context, festivalName } = params;
  const discountLabel = type === "percentage" ? `${value}% off` : `$${value.toFixed(2)} off`;
  const manageUrl = `${getSiteUrl()}/organizer-dashboard?section=discount-waiver`;

  await createNotification(prisma, {
    userId: organizer.id,
    source: "System",
    title: isWaiver ? "Waiver Code Redeemed" : "Discount Code Redeemed",
    body: `${redeemerName} used "${code}" (${discountLabel}) — ${context}.`,
    link: manageUrl,
    audience: "organizer",
    category: "discount_codes",
  });

  if (!(await isNotificationCategoryEnabled(prisma, organizer.id, "organizer", "discount_codes"))) return;

  await sendEmail({
    to: (await getNotificationEmail(prisma, organizer.id, "organizer")) ?? organizer.email,
    subject: `${isWaiver ? "Waiver" : "Discount"} Code Redeemed — "${code}"`,
    html: discountCodeRedeemedEmail({
      organizerName: organizer.name,
      code,
      isWaiver,
      discountLabel,
      redeemerName,
      context,
      festivalName,
      manageUrl,
    }),
  });
}
