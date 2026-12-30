import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireSuperAdmin } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { sendAdminRoleChanged, sendAdminAccessRevoked } from "@/lib/server/invitation-emails";

const patchSchema = z.object({
  roleId: z.string().min(1).nullable().optional(),
  isSuperAdmin: z.boolean().optional(),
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

  const reqMeta = requestMeta(await headers());
  const actorId = session!.user.id;
  const result = await prisma.$transaction(async (tx) => {
    // Lock in a consistent order so two admins cannot revoke each other simultaneously.
    await tx.$queryRaw`SELECT id FROM "user" WHERE id IN (${id}, ${actorId}) ORDER BY id FOR UPDATE`;
    const actorIsActive = await tx.user.findFirst({
      where: { id: actorId, isAdmin: true, isSuperAdmin: true, suspended: false }, select: { id: true },
    });
    if (!actorIsActive) return NextResponse.json({ error: { code: "FORBIDDEN", message: "Superadmin access required." } }, { status: 403 });
    const target = await tx.user.findUnique({ where: { id } });
    if (!target?.isAdmin) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Admin not found." } }, { status: 404 });
    }

    if (parsed.data.isSuperAdmin === false && target.id === session!.user.id) {
      return NextResponse.json({ error: { code: "BAD_REQUEST", message: "You can't remove your own superadmin status." } }, { status: 400 });
    }

    if (parsed.data.roleId) {
      const role = await tx.adminRole.findUnique({ where: { id: parsed.data.roleId } });
      if (!role) {
        return NextResponse.json({ error: { code: "NOT_FOUND", message: "Role not found." } }, { status: 404 });
      }
    }

    const updated = await tx.user.update({
      where: { id },
      data: {
        ...(parsed.data.roleId !== undefined ? { adminRoleId: parsed.data.roleId } : {}),
        ...(parsed.data.isSuperAdmin !== undefined ? { isSuperAdmin: parsed.data.isSuperAdmin } : {}),
      },
      include: { adminRole: { select: { name: true } } },
    });

    const actor = { id: session!.user.id, role: "admin" as const, name: session!.user.name, email: session!.user.email };

    if (parsed.data.roleId !== undefined) {
      await logActivity(tx, {
        action: "admin.access_updated",
        actor,
        entityType: "User",
        entityId: id,
        summary: `Superadmin ${session!.user.name} changed ${updated.email}'s admin role to ${updated.adminRole?.name ?? "full access (no role)"}.`,
        request: reqMeta,
      });
    }
    if (parsed.data.isSuperAdmin !== undefined) {
      await logActivity(tx, {
        action: "admin.access_updated",
        actor,
        entityType: "User",
        entityId: id,
        summary: `Superadmin ${session!.user.name} ${parsed.data.isSuperAdmin ? "granted" : "removed"} superadmin status for ${updated.email}.`,
        request: reqMeta,
      });
    }
    return updated;
  });
  if (result instanceof NextResponse) return result;
  const updated = result;
  if (parsed.data.roleId !== undefined) {
    await sendAdminRoleChanged({ name: updated.name, email: updated.email, roleName: updated.adminRole?.name ?? null }).catch((err) =>
      console.error("Failed to send admin role changed email", err),
    );
  }

  return NextResponse.json({
    data: {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      isSuperAdmin: updated.isSuperAdmin,
      suspended: updated.suspended,
      createdAt: updated.createdAt,
      role: updated.adminRoleId ? { id: updated.adminRoleId, name: updated.adminRole?.name ?? "" } : null,
    },
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireSuperAdmin();
  if (error) return error;
  const { id } = await params;

  if (id === session!.user.id) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "You can't revoke your own admin access." } }, { status: 400 });
  }

  const reqMeta = requestMeta(await headers());
  const actorId = session!.user.id;
  const result = await prisma.$transaction(async (tx) => {
    // Lock in a consistent order so two admins cannot revoke each other simultaneously.
    await tx.$queryRaw`SELECT id FROM "user" WHERE id IN (${id}, ${actorId}) ORDER BY id FOR UPDATE`;
    const actorIsActive = await tx.user.findFirst({
      where: { id: actorId, isAdmin: true, isSuperAdmin: true, suspended: false }, select: { id: true },
    });
    if (!actorIsActive) return NextResponse.json({ error: { code: "FORBIDDEN", message: "Superadmin access required." } }, { status: 403 });
    const target = await tx.user.findUnique({ where: { id } });
    if (!target?.isAdmin) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Admin not found." } }, { status: 404 });
    }

    await tx.user.update({ where: { id }, data: { isAdmin: false, isSuperAdmin: false, adminRoleId: null } });

    await logActivity(tx, {
      action: "admin.access_revoked",
      actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
      entityType: "User",
      entityId: id,
      summary: `Superadmin ${session!.user.name} revoked admin access for ${target.email}.`,
      request: reqMeta,
    });
    return target;
  });
  if (result instanceof NextResponse) return result;
  const target = result;

  await sendAdminAccessRevoked({ name: target.name, email: target.email }).catch((err) =>
    console.error("Failed to send admin access revoked email", err),
  );

  return NextResponse.json({ data: { id } });
}
