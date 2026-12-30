import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET() {
  const { error } = await requireChannelPermission("category-pages", "view");
  if (error) return error;

  const rows = await prisma.categoryLandingPage.findMany({ orderBy: { slug: "asc" } });
  return NextResponse.json({ data: rows });
}
