import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { requireChannelPermission } from "@/lib/admin-auth";
import { auth, prisma } from "@/lib/auth";
import { logActivity } from "@/lib/activity-log";
import {
  getAutoMembershipSetting,
  upsertAutoMembershipSetting,
  DEFAULT_EMAIL_SUBJECT,
  DEFAULT_EMAIL_BODY,
} from "@/lib/server/auto-membership";

const putSchema = z
  .object({
    isActive: z.boolean(),
    campaignName: z.string().trim().min(1, "Name this campaign.").max(120),
    startDate: z.string(),
    endDate: z.string(),
    targetCreator: z.boolean(),
    targetOrganizer: z.boolean(),
    planId: z.enum(["pro", "premium"]),
    durationType: z.enum(["monthly", "annual", "custom"]),
    durationDays: z.number().int().min(1).max(3650).nullable().optional(),
    emailSubject: z.string().trim().min(1).max(200),
    emailBody: z.string().trim().min(1).max(5000),
  })
  .refine((v) => v.targetCreator || v.targetOrganizer, { message: "Target at least one role.", path: ["targetOrganizer"] })
  .refine((v) => new Date(v.startDate).getTime() < new Date(v.endDate).getTime(), {
    message: "End date must be after the start date.",
    path: ["endDate"],
  })
  .refine((v) => v.durationType !== "custom" || (v.durationDays !== undefined && v.durationDays !== null), {
    message: "Enter a length in days for a custom (season) duration.",
    path: ["durationDays"],
  });

export async function GET() {
  const { error } = await requireChannelPermission("auto-membership", "view");
  if (error) return error;

  const setting = await getAutoMembershipSetting();
  if (setting) return NextResponse.json({ data: setting });

  // No campaign configured yet — hand back sensible defaults for the form.
  const now = new Date();
  const oneMonthOut = new Date(now);
  oneMonthOut.setMonth(oneMonthOut.getMonth() + 1);
  return NextResponse.json({
    data: {
      id: "singleton",
      isActive: false,
      campaignName: "",
      startDate: now.toISOString(),
      endDate: oneMonthOut.toISOString(),
      targetCreator: true,
      targetOrganizer: true,
      planId: "pro",
      durationType: "monthly",
      durationDays: null,
      emailSubject: DEFAULT_EMAIL_SUBJECT,
      emailBody: DEFAULT_EMAIL_BODY,
    },
  });
}

export async function PUT(request: Request) {
  const { error } = await requireChannelPermission("auto-membership", "edit");
  if (error) return error;

  const parsed = putSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Invalid payload.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const v = parsed.data;
  const saved = await upsertAutoMembershipSetting({
    isActive: v.isActive,
    campaignName: v.campaignName,
    startDate: new Date(v.startDate),
    endDate: new Date(v.endDate),
    targetCreator: v.targetCreator,
    targetOrganizer: v.targetOrganizer,
    planId: v.planId,
    durationType: v.durationType,
    durationDays: v.durationDays,
    emailSubject: v.emailSubject,
    emailBody: v.emailBody,
  });

  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  await logActivity(prisma, {
    action: "admin.auto_membership_update",
    actor: { id: session?.user?.id ?? null, role: "admin", name: session?.user?.name, email: session?.user?.email },
    entityType: "AutoMembershipSetting",
    entityId: saved.id,
    summary: `${session?.user?.name || "An admin"} ${v.isActive ? "activated" : "saved"} the "${v.campaignName}" auto-membership campaign.`,
  }).catch((err) => console.error("Failed to log admin.auto_membership_update:", err));

  return NextResponse.json({ data: saved });
}
