import { hasConfiguredDatabase } from "@/lib/db-configured";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";

// Public reference-data endpoint — the Pro/Premium badge branding
// (icon/label/color, or a full custom image) every MembershipBadge render
// site reads. No auth required (read-only, small, cacheable).
export async function GET() {
  if (!hasConfiguredDatabase()) return NextResponse.json({ data: {} });
  const rows = await prisma.membershipTierBadge.findMany();
  const data: Record<string, { label: string; iconKey: string; accentColor: string; badgeImageUrl: string | null }> = {};
  for (const r of rows) {
    data[r.tier] = { label: r.label, iconKey: r.iconKey, accentColor: r.accentColor, badgeImageUrl: r.badgeImageUrl };
  }
  return NextResponse.json({ data });
}
