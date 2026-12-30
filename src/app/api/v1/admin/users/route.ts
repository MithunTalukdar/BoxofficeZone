import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { sendAccountSuspensionEmail } from "@/lib/server/verification-emails";

export async function GET(req: Request) {
  const { error } = await requireChannelPermission("users", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const role = searchParams.get("role");
  const suspendedOnly = searchParams.get("suspended") === "true";

  const users = await prisma.user.findMany({
    where: {
      ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] } : {}),
      ...(role ? { role } : {}),
      ...(suspendedOnly ? { suspended: true } : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      creatorMembership: true,
      organizerMembership: true,
      hasOrganizerAccount: true,
      isAdmin: true,
      suspended: true,
      createdAt: true,
      creatorProfile: { select: { isVerified: true } },
      _count: {
        select: {
          submissionsAsCreator: true,
          organizedFestivals: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return NextResponse.json({
    data: users.map(u => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      creatorMembership: u.creatorMembership,
      organizerMembership: u.organizerMembership,
      hasOrganizerAccount: u.hasOrganizerAccount,
      isAdmin: u.isAdmin,
      suspended: u.suspended,
      createdAt: u.createdAt,
      isVerified: u.creatorProfile?.isVerified ?? null,
      submissionCount: u._count.submissionsAsCreator,
      festivalCount: u._count.organizedFestivals,
    })),
  });
}

// Membership tier changes go through /api/v1/admin/users/[userId]/membership
// instead (it grants a real, expiring MembershipSubscription rather than
// just overwriting the cached tier label here).
const patchSchema = z.object({
  userId: z.string().min(1),
  suspended: z.boolean().optional(),
  isVerified: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  const { session, error } = await requireChannelPermission("users", "edit");
  if (error) return error;

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }
  const { userId, isVerified, ...userUpdates } = parsed.data;

  const before = await prisma.user.findUnique({ where: { id: userId }, select: { suspended: true, name: true, email: true, role: true } });
  if (!before) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "User not found." } }, { status: 404 });
  }

  const updated = Object.keys(userUpdates).length
    ? await prisma.user.update({
        where: { id: userId },
        data: userUpdates,
        select: { id: true, suspended: true, creatorMembership: true, organizerMembership: true },
      })
    : { id: userId };

  if (userUpdates.suspended) await prisma.session.deleteMany({ where: { userId } });

  if (isVerified !== undefined) {
    const result = await prisma.creatorProfile.updateMany({ where: { userId }, data: { isVerified } });
    if (result.count === 0) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "This user has no creator profile to verify." } }, { status: 404 });
    }
  }

  const reqMeta = requestMeta(await headers());
  const admin = { id: session!.user.id, role: "admin" as const, name: session!.user.name, email: session!.user.email };

  if (userUpdates.suspended !== undefined && userUpdates.suspended !== before.suspended) {
    await logActivity(prisma, {
      action: userUpdates.suspended ? "admin.user_suspend" : "admin.user_unsuspend",
      actor: admin,
      entityType: "User",
      entityId: userId,
      summary: `Admin ${userUpdates.suspended ? "suspended" : "unsuspended"} ${before.name} (${before.email}).`,
      request: reqMeta,
    });

    sendAccountSuspensionEmail({
      accountLabel: before.role === "creator" || before.role === "organizer" ? before.role : "account",
      suspended: userUpdates.suspended,
      user: { name: before.name, email: before.email },
    }).catch(err => console.error("Failed to send account suspension email:", err));
  }
  if (isVerified !== undefined) {
    await logActivity(prisma, {
      action: "admin.user_edit",
      actor: admin,
      entityType: "User",
      entityId: userId,
      summary: `Admin ${isVerified ? "verified" : "unverified"} ${before.name}'s creator profile.`,
      request: reqMeta,
    });
  }

  return NextResponse.json({ data: { ...updated, isVerified } });
}
