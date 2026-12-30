import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { getInviteCreditPlans, setInviteCreditPlans } from "@/lib/server/inviteCredits";

const putSchema = z.object({
  plans: z
    .array(
      z.object({
        credits: z.number().int().positive(),
        monthlyPrice: z.number().min(0),
        annualPrice: z.number().min(0),
      }),
    )
    .max(50),
});

export async function GET() {
  const { error } = await requireChannelPermission("invite-credits", "view");
  if (error) return error;
  return NextResponse.json({ data: await getInviteCreditPlans() });
}

export async function PUT(request: Request) {
  const { session, error } = await requireChannelPermission("invite-credits", "edit");
  if (error) return error;

  const parsed = putSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid credit plan payload.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  await setInviteCreditPlans(parsed.data.plans);
  await logActivity(prisma, {
    action: "admin.invite_credit_plans_update",
    actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
    entityType: "InviteCreditPlan",
    entityId: "all",
    summary: `Admin updated ${parsed.data.plans.length} invite credit pack(s).`,
    metadata: { plans: parsed.data.plans },
    request: requestMeta(await headers()),
  });
  return NextResponse.json({ data: await getInviteCreditPlans() });
}
