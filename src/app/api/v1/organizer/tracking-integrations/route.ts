import { planDenial } from "@/lib/server/plan-access";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";
import { createNotification } from "@/lib/notifications";
import { isNotificationCategoryEnabled, getNotificationEmail } from "@/lib/notification-preferences";
import { sendEmail } from "@/lib/email";
import { adminAlertEmail } from "@/lib/email-templates";

const TRACKING_FIELD_LABELS = {
  ga4MeasurementId: "Google Analytics 4",
  metaPixelId: "Meta Pixel",
  googleAdsId: "Google Ads",
} as const;

export async function GET() {
  const { organizerId, error } = await requireOrganizerAccess("integrations", "view");
  if (error) return error;
  const denied = await planDenial(organizerId!, "organizer", "integration");
  if (denied) return denied;

  const festival = await getOrganizerFestival(organizerId!);
  if (!festival) {
    return NextResponse.json({ data: null });
  }

  return NextResponse.json({
    data: {
      ga4MeasurementId: festival.ga4MeasurementId ?? "",
      metaPixelId: festival.metaPixelId ?? "",
      googleAdsId: festival.googleAdsId ?? "",
      customTrackingScript: festival.customTrackingScript ?? "",
    },
  });
}

// Each field is nullable so a PATCH can disconnect one tag ({ ga4MeasurementId: null })
// without touching the others — omit a key entirely to leave it as-is.
const bodySchema = z.object({
  ga4MeasurementId: z.string().max(64).nullable().optional(),
  metaPixelId: z.string().max(64).nullable().optional(),
  googleAdsId: z.string().max(64).nullable().optional(),
  customTrackingScript: z.string().max(20000).nullable().optional(),
});

export async function PATCH(req: Request) {
  const { organizerId, error } = await requireOrganizerAccess("integrations", "manage");
  if (error) return error;
  const denied = await planDenial(organizerId!, "organizer", "integration");
  if (denied) return denied;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }

  const festival = await getOrganizerFestival(organizerId!);
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "No festival to update yet — save your festival details first." } }, { status: 404 });
  }

  const { ga4MeasurementId, metaPixelId, googleAdsId, customTrackingScript } = parsed.data;
  const updated = await prisma.festival.update({
    where: { id: festival.id },
    data: {
      ...(ga4MeasurementId !== undefined ? { ga4MeasurementId: ga4MeasurementId?.trim() || null } : {}),
      ...(metaPixelId !== undefined ? { metaPixelId: metaPixelId?.trim() || null } : {}),
      ...(googleAdsId !== undefined ? { googleAdsId: googleAdsId?.trim() || null } : {}),
      ...(customTrackingScript !== undefined ? { customTrackingScript: customTrackingScript?.trim() || null } : {}),
    },
    select: { ga4MeasurementId: true, metaPixelId: true, googleAdsId: true, customTrackingScript: true },
  });

  const changes: string[] = [];
  for (const field of Object.keys(TRACKING_FIELD_LABELS) as (keyof typeof TRACKING_FIELD_LABELS)[]) {
    if (parsed.data[field] === undefined) continue;
    const before = festival[field];
    const after = updated[field];
    if (before === after) continue;
    changes.push(after ? `${TRACKING_FIELD_LABELS[field]} connected` : `${TRACKING_FIELD_LABELS[field]} removed`);
  }
  if (changes.length > 0) {
    const title = "Integration Update";
    const body = changes.join(", ") + ".";
    await createNotification(prisma, {
      userId: organizerId!,
      source: "System",
      title,
      body,
      audience: "organizer",
      category: "integration",
    });
    if (await isNotificationCategoryEnabled(prisma, organizerId!, "organizer", "integration")) {
      const organizer = await prisma.user.findUnique({ where: { id: organizerId! }, select: { email: true } });
      if (organizer?.email) {
        await sendEmail({
          to: (await getNotificationEmail(prisma, organizerId!, "organizer")) ?? organizer.email,
          subject: title,
          html: adminAlertEmail({ title, body }),
        }).catch((err) => console.error("Failed to send integration-update email:", err));
      }
    }
  }

  return NextResponse.json({
    data: {
      ga4MeasurementId: updated.ga4MeasurementId ?? "",
      metaPixelId: updated.metaPixelId ?? "",
      googleAdsId: updated.googleAdsId ?? "",
      customTrackingScript: updated.customTrackingScript ?? "",
    },
  });
}
