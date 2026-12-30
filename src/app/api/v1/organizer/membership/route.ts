import { NextResponse } from "next/server";
import { requireOrganizerAccess } from "@/lib/organizer-auth";
import { getMembershipStatus } from "@/lib/server/membership-actions";

export async function GET() {
  const { session, organizerId, error } = await requireOrganizerAccess("settings", "none");
  if (error) return error;

  const data = await getMembershipStatus(organizerId, "organizer");
  // A workspace grant includes plan access only. Payment and debt details stay personal.
  const visible = organizerId !== session!.user.id
    ? { membership: data.membership, planId: data.planId }
    : data;
  return NextResponse.json({ data: visible }, { headers: { "Cache-Control": "private, no-store" } });
}
