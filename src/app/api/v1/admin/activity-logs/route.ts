import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";

const PAGE_SIZE = 50;

export async function GET(req: Request) {
  const { error } = await requireChannelPermission("activity-logs", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const role = searchParams.get("role") ?? "";
  const category = searchParams.get("category") ?? "";
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const cursor = searchParams.get("cursor") ?? "";

  const where = {
    ...(role ? { actorRole: role } : {}),
    ...(category ? { category } : {}),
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

  return NextResponse.json({
    data: {
      rows: page,
      nextCursor: hasMore ? page[page.length - 1].id : null,
    },
  });
}

// Wipes the entire activity log table, then writes a single fresh entry
// recording the wipe itself — so clearing the log is the one action that's
// never lost from the log.
export async function DELETE() {
  const { session, error } = await requireChannelPermission("activity-logs", "delete");
  if (error) return error;

  const { count } = await prisma.activityLog.deleteMany({});

  await logActivity(prisma, {
    action: "admin.activity_logs_clear",
    actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
    summary: `Admin cleared all activity logs (${count} entr${count === 1 ? "y" : "ies"} removed).`,
    metadata: { deletedCount: count },
    request: requestMeta(await headers()),
  });

  return NextResponse.json({ data: { deletedCount: count } });
}
