import { hasConfiguredDatabase } from "@/lib/db-configured";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";

export async function GET() {
  if (!hasConfiguredDatabase()) return NextResponse.json({ data: [] });
  const links = await prisma.socialMediaLink.findMany({
    where: { active: true },
    orderBy: { order: "asc" },
    select: { id: true, platform: true, icon: true, url: true, color: true },
  });

  const hidden = await prisma.categoryLandingPage.findMany({ where: { showInFooter: false }, select: { slug: true } });
  return NextResponse.json({ data: links, hiddenCategories: hidden.map(({ slug }) => slug) });
}
