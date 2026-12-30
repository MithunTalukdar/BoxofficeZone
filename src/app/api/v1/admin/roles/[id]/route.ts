import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireSuperAdmin } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { sendAdminRoleChanged } from "@/lib/server/invitation-emails";
import { ADMIN_CHANNEL_IDS } from "@/app/admin/components/channels";

const permissionSchema = z.object({
  channel: z.enum(ADMIN_CHANNEL_IDS as [string, ...string[]]),
  canView: z.boolean(),
  canEdit: z.boolean(),
  canDelete: z.boolean(),
});

const patchSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  description: z.string().trim().max(300).nullable().optional(),
  permissions: z.array(permissionSchema).optional(),
  canImpersonate: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireSuperAdmin();
  if (error) return error;
  const { id } = await params;

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }

  const role = await prisma.adminRole.findUnique({ where: { id } });
  if (!role) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Role not found." } }, { status: 404 });
  }

  if (parsed.data.name && parsed.data.name !== role.name) {
    const clash = await prisma.adminRole.findUnique({ where: { name: parsed.data.name } });
    if (clash) {
      return NextResponse.json({ error: { code: "CONFLICT", message: "A role with this name already exists." } }, { status: 409 });
    }
  }

  const meaningful = parsed.data.permissions?.filter((p) => p.canView || p.canEdit || p.canDelete);

  if (meaningful && new Set(meaningful.map(p => p.channel)).size !== meaningful.length) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Duplicate permission channel." } }, { status: 400 });
  }
  const reqMeta = requestMeta(await headers());
  const updated = await prisma.$transaction(async (tx) => {
    // Serialize permission replacement with other edits and deletion of this role.
    await tx.$queryRaw`SELECT id FROM "admin_role" WHERE id = ${id} FOR UPDATE`;
    const before = await tx.adminRole.findUnique({ where: { id }, include: { permissions: true } });
    if (!before) return null;
    if (meaningful) {
      await tx.adminRolePermission.deleteMany({ where: { roleId: id } });
      if (meaningful.length) {
        await tx.adminRolePermission.createMany({
          data: meaningful.map((p) => ({ roleId: id, channel: p.channel, canView: p.canView, canEdit: p.canEdit, canDelete: p.canDelete })),
        });
      }
    }
    const updated = await tx.adminRole.update({
      where: { id },
      data: {
        ...(parsed.data.name ? { name: parsed.data.name } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description || null } : {}),
        ...(parsed.data.canImpersonate !== undefined ? { canImpersonate: parsed.data.canImpersonate } : {}),
      },
      include: { permissions: true, admins: { select: { id: true, name: true, email: true } } },
    });
    await logActivity(tx, {
      action: "admin.role_update",
      actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
      entityType: "AdminRole",
      entityId: id,
      summary: `Superadmin ${session!.user.name} updated admin role "${updated.name}".`,
      metadata: {
        before: { permissions: before.permissions, canImpersonate: before.canImpersonate },
        after: { permissions: updated.permissions, canImpersonate: updated.canImpersonate },
      },
      request: reqMeta,
    });
    return updated;
  });
  if (!updated) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Role not found." } }, { status: 404 });

  // Permission changes affect everyone holding this role right now — let
  // them know their access just shifted.
  if (meaningful) {
    for (const admin of updated.admins) {
      await sendAdminRoleChanged({ name: admin.name, email: admin.email, roleName: updated.name }).catch((err) =>
        console.error("Failed to send admin role changed email", err),
      );
    }
  }

  return NextResponse.json({
    data: {
      id: updated.id,
      name: updated.name,
      description: updated.description,
      adminCount: updated.admins.length,
      canImpersonate: updated.canImpersonate,
      permissions: updated.permissions.map((p) => ({ channel: p.channel, canView: p.canView, canEdit: p.canEdit, canDelete: p.canDelete })),
    },
  });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireSuperAdmin();
  if (error) return error;
  const { id } = await params;

  const request = requestMeta(await headers());
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "admin_role" WHERE id = ${id} FOR UPDATE`;
    const role = await tx.adminRole.findUnique({ where: { id }, include: { _count: { select: { admins: true } } } });
    if (!role) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Role not found." } }, { status: 404 });
    }

    // Deleting the role SetNulls adminRoleId on every holder (see schema),
    // which would silently promote them to a "legacy" full-access admin —
    // refuse instead, so a superadmin must explicitly reassign or revoke
    // each holder first.
    if (role._count.admins > 0) {
      return NextResponse.json(
        {
          error: {
            code: "CONFLICT",
            message: `"${role.name}" is still assigned to ${role._count.admins} admin${role._count.admins === 1 ? "" : "s"}. Reassign or revoke them first.`,
          },
        },
        { status: 409 },
      );
    }

    await tx.adminRole.delete({ where: { id } });

    await logActivity(tx, {
      action: "admin.role_delete",
      actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
      entityType: "AdminRole",
      entityId: id,
      summary: `Superadmin ${session!.user.name} deleted admin role "${role.name}".`,
      request,
    });

    return NextResponse.json({ data: { id, unassignedAdmins: role._count.admins } });
  });
}
