import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireSuperAdmin } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { ADMIN_CHANNEL_IDS } from "@/app/admin/components/channels";

const permissionSchema = z.object({
  channel: z.enum(ADMIN_CHANNEL_IDS as [string, ...string[]]),
  canView: z.boolean(),
  canEdit: z.boolean(),
  canDelete: z.boolean(),
});

export async function GET() {
  const { error } = await requireSuperAdmin();
  if (error) return error;

  const roles = await prisma.adminRole.findMany({
    include: { permissions: true, _count: { select: { admins: true } } },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({
    data: roles.map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      adminCount: r._count.admins,
      canImpersonate: r.canImpersonate,
      permissions: r.permissions.map((p) => ({ channel: p.channel, canView: p.canView, canEdit: p.canEdit, canDelete: p.canDelete })),
    })),
  });
}

const createSchema = z.object({
  name: z.string().trim().min(1).max(60),
  description: z.string().trim().max(300).optional(),
  permissions: z.array(permissionSchema).default([]),
  canImpersonate: z.boolean().optional(),
});

export async function POST(req: Request) {
  const { session, error } = await requireSuperAdmin();
  if (error) return error;

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }
  const { name, description, permissions, canImpersonate } = parsed.data;

  const existing = await prisma.adminRole.findUnique({ where: { name } });
  if (existing) {
    return NextResponse.json({ error: { code: "CONFLICT", message: "A role with this name already exists." } }, { status: 409 });
  }

  // Only rows the caller actually granted something for are worth storing.
  const meaningful = permissions.filter((p) => p.canView || p.canEdit || p.canDelete);

  if (new Set(meaningful.map(p => p.channel)).size !== meaningful.length) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Duplicate permission channel." } }, { status: 400 });
  }

  const request = requestMeta(await headers());
  const role = await prisma.$transaction(async (tx) => {
    const role = await tx.adminRole.create({
      data: {
        name,
        description: description || null,
        canImpersonate: canImpersonate ?? false,
        permissions: { create: meaningful.map((p) => ({ channel: p.channel, canView: p.canView, canEdit: p.canEdit, canDelete: p.canDelete })) },
      },
      include: { permissions: true },
    });

    await logActivity(tx, {
      action: "admin.role_create",
      actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
      entityType: "AdminRole",
      entityId: role.id,
      summary: `Superadmin ${session!.user.name} created admin role "${role.name}".`,
      metadata: { permissions: meaningful, canImpersonate: role.canImpersonate },
      request,
    });
    return role;
  });

  return NextResponse.json({
    data: {
      id: role.id,
      name: role.name,
      description: role.description,
      adminCount: 0,
      canImpersonate: role.canImpersonate,
      permissions: role.permissions.map((p) => ({ channel: p.channel, canView: p.canView, canEdit: p.canEdit, canDelete: p.canDelete })),
    },
  });
}
