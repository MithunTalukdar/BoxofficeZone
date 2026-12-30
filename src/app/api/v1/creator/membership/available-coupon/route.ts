import { NextResponse } from "next/server";
import { requireCreator } from "@/lib/creator-auth";
import { findAvailableCoupons } from "@/lib/server/membership-actions";

export async function GET() {
  const { session, error } = await requireCreator();
  if (error) return error;

  const data = await findAvailableCoupons(session!.user.id, "creator");
  return NextResponse.json({ data });
}
