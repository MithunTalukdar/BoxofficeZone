import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET() {
  const { error } = await requireChannelPermission("deadline-waivers", "view");
  if (error) return error;

  const total = await prisma.discountCode.count({ where: { isDeadlineWaiver: true, status: "pending_admin" } });
  return NextResponse.json({ data: { total } });
}
