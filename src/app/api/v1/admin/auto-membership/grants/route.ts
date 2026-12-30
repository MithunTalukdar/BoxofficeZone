import { NextResponse } from "next/server";
import { requireChannelPermission } from "@/lib/admin-auth";
import { listRecentAutoMembershipGrants } from "@/lib/server/auto-membership";

export async function GET() {
  const { error } = await requireChannelPermission("auto-membership", "view");
  if (error) return error;

  const grants = await listRecentAutoMembershipGrants(50);
  return NextResponse.json({
    data: grants.map((g) => ({
      id: g.id,
      user: g.user,
      role: g.role,
      planId: g.planId,
      grantedAt: g.grantedAt.toISOString(),
    })),
  });
}
