import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { auth, prisma } from "@/lib/auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { scheduleAccountDeletion } from "@/lib/server/account-deletion";

const bodySchema = z.object({
  confirm: z.literal("DELETE", { message: "Type DELETE to confirm." }),
  // Required for accounts that have a password; accounts created only through Google have none.
  password: z.string().optional(),
});

// Starts the deletion of the signed-in user's own account. It is undoable: the account is locked and
// signed out, an email with a recovery link goes out, and it is permanently deleted after the
// Super Admin-configured grace period (see src/lib/server/account-deletion.ts). Accounts that still
// hold money or running festival data are refused with a clear reason.
export async function DELETE(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "You must be signed in." } }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Type DELETE to confirm." } },
      { status: 400 },
    );
  }

  const userId = session.user.id;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, recoveryEmail: true, isAdmin: true, deletionScheduledAt: true, creatorWalletDebt: true, organizerWalletDebt: true },
  });
  if (!user) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Account not found." } }, { status: 404 });
  }

  if (user.isAdmin) {
    return NextResponse.json(
      { error: { code: "ADMIN_ACCOUNT", message: "Admin accounts can't be deleted here. Ask another admin to remove access first." } },
      { status: 403 },
    );
  }

  const hasPassword = !!(await prisma.account.findFirst({ where: { userId, providerId: "credential" }, select: { id: true } }));
  if (hasPassword) {
    if (!parsed.data.password) {
      return NextResponse.json({ error: { code: "PASSWORD_REQUIRED", message: "Enter your password to confirm." } }, { status: 400 });
    }
    const verified = await auth.api.verifyPassword({ headers: await headers(), body: { password: parsed.data.password } }).catch(() => null);
    if (!verified?.status) {
      return NextResponse.json({ error: { code: "INVALID_PASSWORD", message: "Incorrect password." } }, { status: 400 });
    }
  }

  if (Number(user.creatorWalletDebt) > 0 || Number(user.organizerWalletDebt) > 0) {
    return NextResponse.json(
      { error: { code: "OUTSTANDING_BALANCE", message: "You have an outstanding wallet balance. Clear it before deleting your account." } },
      { status: 409 },
    );
  }

  const liveFestivals = await prisma.festival.count({
    where: { organizerId: userId, OR: [{ ticketOrders: { some: {} } }, { submissions: { some: {} } }] },
  });
  if (liveFestivals > 0) {
    return NextResponse.json(
      {
        error: {
          code: "FESTIVAL_HAS_ACTIVITY",
          message: "Your festival has submissions or ticket sales, so it can't be deleted automatically. Contact support and we'll close it with you.",
        },
      },
      { status: 409 },
    );
  }

  if (user.deletionScheduledAt) {
    return NextResponse.json({ error: { code: "ALREADY_SCHEDULED", message: "This account is already scheduled for deletion." } }, { status: 409 });
  }

  let scheduledAt: Date;
  let graceDays: number;
  try {
    ({ scheduledAt, graceDays } = await scheduleAccountDeletion(user));
  } catch (err) {
    console.error("Couldn't schedule account deletion:", err);
    return NextResponse.json(
      { error: { code: "EMAIL_FAILED", message: "We couldn't send your recovery email, so your account was not deleted. Please try again in a moment." } },
      { status: 500 },
    );
  }

  await logActivity(prisma, {
    action: "account.delete_request",
    actor: { id: user.id, role: "user", name: user.name, email: user.email },
    entityType: "User",
    entityId: user.id,
    summary: `${user.name || user.email} asked to delete their account (permanent on ${scheduledAt.toISOString().slice(0, 10)} unless recovered).`,
    request: requestMeta(await headers()),
  }).catch((err) => console.error("Failed to log account.delete_request:", err));

  return NextResponse.json({ data: { ok: true, scheduledAt: scheduledAt.toISOString(), graceDays } });
}
