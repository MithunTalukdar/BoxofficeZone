import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { prisma } from "@/lib/auth";
import { eligible, features, plans, roles } from "@/lib/plan-access";

const rule = z.object({
  role: z.enum(roles), plan: z.enum(plans), feature: z.enum(features), enabled: z.boolean(),
}).strict();

export async function GET() {
  const { error } = await requireSuperAdmin();
  if (error) return error;
  return NextResponse.json({ data: await prisma.planAccessRule.findMany() }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function PUT(request: Request) {
  const { session, error } = await requireSuperAdmin();
  if (error) return error;
  const parsed = rule.safeParse(await request.json().catch(() => null));
  if (!parsed.success || !eligible(parsed.data.plan, parsed.data.feature)) {
    return NextResponse.json({ error: "Invalid plan or feature" }, { status: 400 });
  }
  const { enabled, ...key } = parsed.data;
  const user = session!.user;
  const data = await prisma.$transaction(async tx => {
    const saved = await tx.planAccessRule.upsert({
      where: { role_plan_feature: key }, create: parsed.data, update: { enabled },
    });
    await logActivity(tx, {
      action: "admin.plan_access_update",
      actor: { id: user.id, name: user.name, email: user.email, role: "admin" },
      entityType: "PlanAccessRule", entityId: [key.role, key.plan, key.feature].join("/"),
      summary: [key.role, key.plan, key.feature, enabled ? "enabled" : "disabled"].join(" "),
      metadata: parsed.data, request: requestMeta(request.headers),
    });
    return saved;
  });
  return NextResponse.json({ data });
}
