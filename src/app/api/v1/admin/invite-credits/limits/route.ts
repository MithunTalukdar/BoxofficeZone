import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { getInviteLimits, setInviteLimit } from "@/lib/server/inviteCredits";

const putSchema = z.object({
  planId: z.enum(["free", "pro", "premium"]),
  monthly: z.number().int().min(0),
  annual: z.number().int().min(0),
});

export async function GET() {
  const { error } = await requireChannelPermission("invite-credits", "view");
  if (error) return error;
  return NextResponse.json({ data: await getInviteLimits() });
}

export async function PUT(request: Request) {
  const { session, error } = await requireChannelPermission("invite-credits", "edit");
  if (error) return error;

  const parsed = putSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid invite limit payload.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const { planId, monthly, annual } = parsed.data;
  await setInviteLimit(planId, monthly, annual);
  await logActivity(prisma, {
    action: "admin.invite_limits_update",
    actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
    entityType: "InviteLimit",
    entityId: planId,
    summary: `Admin set invite limits for ${planId} to ${monthly}/mo · ${annual}/yr.`,
    metadata: { planId, monthly, annual },
    request: requestMeta(await headers()),
  });
  return NextResponse.json({ data: await getInviteLimits() });
}
