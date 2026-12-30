import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { getPlatformSettings } from "@/lib/platform-settings";
import { setSubmissionFeeDefaults, SUBMISSION_FEE_DEFAULTS } from "@/lib/server/submission-fee";

const putSchema = z.object({
  proPct: z.number().min(0).max(100),
  premiumPct: z.number().min(0).max(100),
});

export async function GET() {
  const { error } = await requireChannelPermission("submission-fees", "view");
  if (error) return error;

  const settings = await getPlatformSettings(prisma);
  return NextResponse.json({
    data: {
      standardPct: 0,
      proPct: Number(settings.submissionFeeProPct),
      premiumPct: Number(settings.submissionFeePremiumPct),
      builtInDefaults: SUBMISSION_FEE_DEFAULTS,
    },
  });
}

export async function PUT(request: Request) {
  const { session, error } = await requireChannelPermission("submission-fees", "edit");
  if (error) return error;

  const parsed = putSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Enter valid percentages between 0 and 100.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const before = await getPlatformSettings(prisma);
  await setSubmissionFeeDefaults(prisma, parsed.data);

  await logActivity(prisma, {
    action: "admin.finance_submission_fee_update",
    actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
    entityType: "PlatformSetting",
    entityId: "singleton",
    summary: `Admin set the BoxOfficeZone submission fee to Pro ${parsed.data.proPct}% / Premium ${parsed.data.premiumPct}% (was ${Number(before.submissionFeeProPct)}% / ${Number(before.submissionFeePremiumPct)}%).`,
    request: requestMeta(await headers()),
  });

  return NextResponse.json({
    data: { standardPct: 0, proPct: parsed.data.proPct, premiumPct: parsed.data.premiumPct },
  });
}
