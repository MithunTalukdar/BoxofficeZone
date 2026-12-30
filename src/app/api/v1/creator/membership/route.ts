import { NextResponse } from "next/server";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { getMembershipStatus } from "@/lib/server/membership-actions";

export async function GET() {
  // Any member of the workspace may read the plan status — the dashboard
  // uses it to gate Premium/Pro tools. Buying/cancelling/downgrading stays
  // owner-only (those routes keep requireCreator()).
  const { creatorId, isTeamMember, error } = await requireCreatorAccess("settings", "none");
  if (error) return error;

  const data = await getMembershipStatus(creatorId!, "creator");
  // A workspace grant includes plan access only. Payment and debt details stay personal.
  const visible = isTeamMember
    ? { membership: data.membership, planId: data.planId }
    : data;
  return NextResponse.json({ data: visible }, { headers: { "Cache-Control": "private, no-store" } });
}
