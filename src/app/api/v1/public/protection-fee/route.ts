import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { getProtectionFeeConfig, getProtectionPerkConfig } from "@/lib/server/protection-fee";

// Public, unauthenticated — lets the ticket and submission checkout UIs show
// the admin-configured "Protection" add-on rate instead of a hardcoded one.
// The actual charge is always recomputed server-side at purchase time; this
// is display-only.
export async function GET() {
  const [config, perks] = await Promise.all([getProtectionFeeConfig(prisma), getProtectionPerkConfig(prisma)]);
  return NextResponse.json({ data: { ...config, ...perks } });
}
