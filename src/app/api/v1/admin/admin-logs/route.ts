import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const PAGE_SIZE = 50;

// A focused view over the same ActivityLog table as /api/v1/admin/activity-logs,
// scoped to actorRole="admin" only — every action an admin took, labeled with
// that admin's *current* role assignment (Superadmin / a named AdminRole /
// full access), not just the generic "admin" actor role stored on the log row.
export async function GET(req: Request) {
  const { error } = await requireChannelPermission("admin-logs", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const adminId = searchParams.get("adminId") ?? "";
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const cursor = searchParams.get("cursor") ?? "";

  const where = {
    actorRole: "admin",
    ...(adminId ? { actorId: adminId } : {}),
    ...(from || to
      ? {
          createdAt: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(`${to}T23:59:59.999Z`) } : {}),
          },
        }
      : {}),
    ...(q
      ? {
          OR: [
            { summary: { contains: q, mode: "insensitive" as const } },
            { actorName: { contains: q, mode: "insensitive" as const } },
            { actorEmail: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const rows = await prisma.activityLog.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: PAGE_SIZE + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });

  const hasMore = rows.length > PAGE_SIZE;
  const page = hasMore ? rows.slice(0, PAGE_SIZE) : rows;

  const actorIds = [...new Set(page.map((r) => r.actorId).filter((id): id is string => !!id))];
  const admins = actorIds.length
    ? await prisma.user.findMany({
        where: { id: { in: actorIds } },
        select: { id: true, isSuperAdmin: true, adminRole: { select: { name: true } } },
      })
    : [];
  const roleById = new Map(
    admins.map((a) => [a.id, a.isSuperAdmin ? "Superadmin" : a.adminRole?.name ?? "Full Access"]),
  );

  return NextResponse.json({
    data: {
      rows: page.map((r) => ({
        ...r,
        adminRoleLabel: r.actorId ? roleById.get(r.actorId) ?? "Removed Admin" : "Unknown",
      })),
      nextCursor: hasMore ? page[page.length - 1].id : null,
    },
  });
}
