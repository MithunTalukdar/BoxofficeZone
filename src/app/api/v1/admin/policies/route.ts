import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireSuperAdmin } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import {
  COMMERCIAL_POLICY_DEFAULTS,
  getCommercialPolicyConfig,
  setCommercialPolicyConfig,
} from "@/lib/server/protection-fee";

const putSchema = z
  .object({
    ticketNonProtectedRefundPct: z.number().min(0).max(100).optional(),
    submissionNonProtectedRefundPct: z.number().min(0).max(100).optional(),
    ticketNonProtectedWindowHours: z.number().int().min(0).max(8760).optional(),
    ticketProtectedWindowDaysBeforeEvent: z.number().int().min(0).max(365).optional(),
    ticketNonProtectedProcessingFeePct: z.number().min(0).max(100).optional(),
    accountDeletionGraceDays: z.number().int().min(1).max(365).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one policy field to update.",
  });

const NO_STORE = { "Cache-Control": "private, no-store" };

export async function GET() {
  const { error } = await requireSuperAdmin();
  if (error) return error;

  const data = await getCommercialPolicyConfig(prisma);
  return NextResponse.json(
    { data: { ...data, builtInDefaults: COMMERCIAL_POLICY_DEFAULTS } },
    { headers: NO_STORE },
  );
}

export async function PUT(request: Request) {
  const { session, error } = await requireSuperAdmin();
  if (error) return error;

  const parsed = putSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid policy payload.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const reqMeta = requestMeta(await headers());
  const actor = {
    id: session!.user.id,
    role: "admin" as const,
    name: session!.user.name,
    email: session!.user.email,
  };

  const result = await prisma.$transaction(async (tx) => {
    const before = await getCommercialPolicyConfig(tx);
    await setCommercialPolicyConfig(tx, parsed.data);
    const after = await getCommercialPolicyConfig(tx);
    await logActivity(tx, {
      action: "admin.commercial_policy_update",
      actor,
      entityType: "PlatformSetting",
      entityId: "singleton",
      summary: `Super Admin updated commercial/retention policies (${Object.keys(parsed.data).join(", ")}).`,
      metadata: { before, after },
      request: reqMeta,
    });
    return after;
  });

  return NextResponse.json(
    { data: { ...result, builtInDefaults: COMMERCIAL_POLICY_DEFAULTS } },
    { headers: NO_STORE },
  );
}
