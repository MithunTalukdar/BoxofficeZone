import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireAdmin } from "@/lib/admin-auth";
import { ADMIN_CHANNEL_IDS } from "@/app/admin/components/channels";

// Every signed-in admin can read their own effective permission map — it
// drives which nav sections the console shows them and whether edit/delete
// controls render. Superadmins and legacy (no-role) admins get full access
// to every channel; role-restricted admins get exactly their role's grid.
export async function GET() {
  const { session, error } = await requireAdmin();
  if (error) return error;

  const user = session!.user as { isSuperAdmin?: boolean; adminRoleId?: string | null };
  const fullAccess = user.isSuperAdmin || !user.adminRoleId;

  if (fullAccess) {
    return NextResponse.json({
      data: {
        isSuperAdmin: !!user.isSuperAdmin,
        fullAccess: true,
        permissions: Object.fromEntries(ADMIN_CHANNEL_IDS.map((c) => [c, { canView: true, canEdit: true, canDelete: true }])),
      },
    });
  }

  const rows = await prisma.adminRolePermission.findMany({ where: { roleId: user.adminRoleId! } });
  const permissions = Object.fromEntries(
    ADMIN_CHANNEL_IDS.map((c) => {
      const row = rows.find((r) => r.channel === c);
      return [c, { canView: row?.canView ?? false, canEdit: !!row?.canView && row.canEdit, canDelete: !!row?.canView && row.canDelete }];
    }),
  );

  return NextResponse.json({ data: { isSuperAdmin: false, fullAccess: false, permissions } });
}
