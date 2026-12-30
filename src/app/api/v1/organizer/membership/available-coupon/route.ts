import { NextResponse } from "next/server";
import { requireOrganizer } from "@/lib/organizer-auth";
import { findAvailableCoupons } from "@/lib/server/membership-actions";

export async function GET() {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const data = await findAvailableCoupons(session!.user.id, "organizer");
  return NextResponse.json({ data });
}
