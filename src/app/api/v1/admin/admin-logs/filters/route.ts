import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

// Powers the "which admin" filter dropdown on the Admin Logs panel.
export async function GET() {
  const { error } = await requireChannelPermission("admin-logs", "view");
  if (error) return error;

  const admins = await prisma.user.findMany({
    where: { isAdmin: true },
    select: { id: true, name: true, email: true, isSuperAdmin: true, adminRole: { select: { name: true } } },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({
    data: admins.map((a) => ({
      id: a.id,
      name: a.name,
      email: a.email,
      roleLabel: a.isSuperAdmin ? "Superadmin" : a.adminRole?.name ?? "Full Access",
    })),
  });
}
