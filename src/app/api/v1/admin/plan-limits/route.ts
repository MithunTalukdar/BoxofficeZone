import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { getPlatformSettings } from "@/lib/platform-settings";

const BUILT_IN_LIMIT_DEFAULTS = {
  festivalsPerYearStandard: 1,
  festivalsPerYearPro: 3,
  festivalsPerYearPremium: 0,
} as const;

function shape(s: { festivalsPerYearStandard: number; festivalsPerYearPro: number; festivalsPerYearPremium: number }) {
  return {
    festivalsPerYearStandard: s.festivalsPerYearStandard,
    festivalsPerYearPro: s.festivalsPerYearPro,
    festivalsPerYearPremium: s.festivalsPerYearPremium,
  };
}

export async function GET() {
  const { error } = await requireChannelPermission("pricing", "view");
  if (error) return error;

  const s = await getPlatformSettings(prisma);
  return NextResponse.json(
    { data: shape(s), builtInDefaults: BUILT_IN_LIMIT_DEFAULTS },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

const patchSchema = z.object({
  // 0 = unlimited
  festivalsPerYearStandard: z.number().int().min(0).max(999).optional(),
  festivalsPerYearPro: z.number().int().min(0).max(999).optional(),
  festivalsPerYearPremium: z.number().int().min(0).max(999).optional(),
});

export async function PATCH(req: Request) {
  const { session, error } = await requireChannelPermission("pricing", "edit");
  if (error) return error;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid plan-limit payload.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const before = shape(await getPlatformSettings(prisma));
  const updated = await prisma.platformSetting.update({ where: { id: "singleton" }, data: parsed.data });
  const after = shape(updated);

  await logActivity(prisma, {
    action: "admin.plan_limits_update",
    actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
    entityType: "PlatformSetting",
    entityId: "singleton",
    summary: `Admin set festival creation limits to Standard ${after.festivalsPerYearStandard} / Pro ${after.festivalsPerYearPro} / Premium ${after.festivalsPerYearPremium} (0 = unlimited).`,
    metadata: { before, after },
    request: requestMeta(await headers()),
  });

  return NextResponse.json({ data: after, builtInDefaults: BUILT_IN_LIMIT_DEFAULTS });
}
