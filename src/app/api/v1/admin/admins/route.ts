import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireSuperAdmin } from "@/lib/admin-auth";
import { requestMeta } from "@/lib/activity-log";
import { provisionAdminLogin } from "@/lib/server/admin-login";

export async function GET() {
  const { error } = await requireSuperAdmin();
  if (error) return error;

  const admins = await prisma.user.findMany({
    where: { isAdmin: true },
    select: {
      id: true,
      name: true,
      email: true,
      isSuperAdmin: true,
      suspended: true,
      createdAt: true,
      adminRole: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({
    data: admins.map((a) => ({
      id: a.id,
      name: a.name,
      email: a.email,
      isSuperAdmin: a.isSuperAdmin,
      suspended: a.suspended,
      createdAt: a.createdAt,
      role: a.adminRole ? { id: a.adminRole.id, name: a.adminRole.name } : null,
    })),
  });
}

const createSchema = z.object({
  email: z.string().trim().email(),
  name: z.string().trim().min(1).max(120).optional(),
  roleId: z.string().min(1).nullable(),
});

export async function POST(req: Request) {
  const { session, error } = await requireSuperAdmin();
  if (error) return error;

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Enter a valid email." } }, { status: 400 });
  }
  const { email, roleId } = parsed.data;

  let roleName: string | null = null;
  if (roleId) {
    const role = await prisma.adminRole.findUnique({ where: { id: roleId } });
    if (!role) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Role not found." } }, { status: 404 });
    }
    roleName = role.name;
  }

  const existing = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } } });
  if (existing?.isAdmin) {
    return NextResponse.json({ error: { code: "CONFLICT", message: "This person is already an admin." } }, { status: 409 });
  }

  const name = parsed.data.name || existing?.name || email.split("@")[0];
  const { user, linkedExisting } = await provisionAdminLogin({
    email, name, roleId, roleName,
    actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
    request: requestMeta(await headers()),
  });

  return NextResponse.json({
    data: {
      id: user.id,
      name: user.name,
      email: user.email,
      isSuperAdmin: user.isSuperAdmin,
      suspended: user.suspended,
      createdAt: user.createdAt,
      role: roleId ? { id: roleId, name: roleName } : null,
      linkedExisting,
    },
  });
}
