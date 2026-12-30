import { hasConfiguredDatabase } from "@/lib/db-configured";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { getPlatformSettings } from "@/lib/platform-settings";
import { normalizeOrganizerSlot, type NavSettings } from "@/lib/nav-settings";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!hasConfiguredDatabase()) {
    return NextResponse.json({
      data: {
        showProjectsNavLink: false,
        showProjectsHomeSection: true,
        organizerNavProjectsSlot: "festivals",
      } satisfies NavSettings,
    });
  }
  const s = await getPlatformSettings(prisma);
  const data: NavSettings = {
    showProjectsNavLink: s.showProjectsNavLink,
    showProjectsHomeSection: s.showProjectsHomeSection,
    organizerNavProjectsSlot: normalizeOrganizerSlot(s.organizerNavProjectsSlot),
  };
  return NextResponse.json({ data });
}
