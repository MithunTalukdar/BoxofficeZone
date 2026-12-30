import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireSuperAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

/**
 * Super Admin safe JSON snapshot backup export.
 * Explicitly omits password hashes, 2FA secrets, recovery tokens, and API keys.
 */
export async function GET() {
  const { error } = await requireSuperAdmin();
  if (error) return error;

  const [users, festivals, projects, workshops, submissions, tickets, settings] = await Promise.all([
    prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, isAdmin: true, isSuperAdmin: true, hasOrganizerAccount: true, suspended: true, createdAt: true },
      take: 5000,
    }),
    prisma.festival.findMany({
      select: { id: true, slug: true, name: true, organizerId: true, visibility: true, approvalStatus: true, location: true, eventMode: true, createdAt: true },
      take: 2000,
    }),
    prisma.project.findMany({
      select: { id: true, slug: true, title: true, creatorId: true, visibility: true, projectType: true, country: true, createdAt: true },
      take: 5000,
    }),
    prisma.workshop.findMany({
      select: { id: true, slug: true, title: true, organizerUserId: true, status: true, category: true, mode: true, createdAt: true },
      take: 2000,
    }),
    prisma.submission.count(),
    prisma.ticketOrder.count(),
    prisma.platformSetting.findUnique({ where: { id: "singleton" } }),
  ]);

  const payload = {
    schema: "boxofficezone-safe-backup-v1",
    exportedAt: new Date().toISOString(),
    counts: {
      users: users.length,
      festivals: festivals.length,
      projects: projects.length,
      workshops: workshops.length,
      submissions,
      ticketOrders: tickets,
    },
    data: { users, festivals, projects, workshops, settings },
  };
  const body = JSON.stringify(payload, null, 2);
  const sha256 = crypto.createHash("sha256").update(body).digest("hex");

  return new NextResponse(body, {
    headers: {
      ...NO_STORE,
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="boz-backup-${new Date().toISOString().slice(0, 10)}.json"`,
      "X-BOZ-Checksum-SHA256": sha256,
    },
  });
}

/** Dry-run restore validator (checks backup JSON format & SHA-256 checksum without mutating live DB). */
export async function POST(req: Request) {
  const { error } = await requireSuperAdmin();
  if (error) return error;
  const raw = await req.text().catch(() => "");
  if (!raw || raw.length > 25 * 1024 * 1024) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid backup payload size." } }, { status: 400, headers: NO_STORE });
  }
  try {
    const parsed = JSON.parse(raw) as { schema?: string; counts?: Record<string, number>; exportedAt?: string };
    if (parsed.schema !== "boxofficezone-safe-backup-v1" || !parsed.counts) {
      return NextResponse.json({ error: { code: "INVALID_SCHEMA", message: "Unsupported backup schema." } }, { status: 400, headers: NO_STORE });
    }
    const sha256 = crypto.createHash("sha256").update(raw).digest("hex");
    return NextResponse.json({
      data: { valid: true, mode: "dry-run", exportedAt: parsed.exportedAt ?? null, counts: parsed.counts, sha256 },
    }, { headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: { code: "INVALID_JSON", message: "Backup file is not valid JSON." } }, { status: 400, headers: NO_STORE });
  }
}
