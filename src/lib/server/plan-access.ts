import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { planTools, type Feature, type Workspace } from "@/lib/plan-access";

export async function workspaceTools(id: string, role: Workspace) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id }, select: { creatorMembership: true, organizerMembership: true },
  });
  const value = role === "creator" ? user.creatorMembership : user.organizerMembership;
  const plan = value === "premium" || value === "pro" ? value : "free";
  const rows = await prisma.planAccessRule.findMany({ where: { role, plan } });
  return { plan, allowed: planTools(role, plan, rows) };
}

export async function planDenial(id: string, role: Workspace, feature: Feature) {
  const access = await workspaceTools(id, role);
  if (access.allowed.includes(feature)) return null;
  const upgrade = access.plan !== "premium" && feature !== "design-services";
  return NextResponse.json({ error: {
    code: upgrade ? "PREMIUM_REQUIRED" : "FEATURE_DISABLED",
    message: upgrade ? "This feature requires Premium." : "This feature is disabled on your plan.",
  } }, { status: 403 });
}
