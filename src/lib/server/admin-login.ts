import { randomBytes, randomUUID } from "crypto";
import { auth, prisma } from "@/lib/auth";
import { sendAdminLoginInvite, sendAdminAccessGranted } from "@/lib/server/invitation-emails";
import { logActivity, type ActorInfo, type RequestMeta } from "@/lib/activity-log";
import { getSiteUrl } from "@/lib/site-url";

const RESET_TOKEN_TTL_SECONDS = 3600;

function generateTempPassword() {
  return randomBytes(9).toString("base64url");
}

/**
 * Grants admin access (with an optional role) to an account by email —
 * links an existing account, or creates a new one and emails them how to
 * get in. Mirrors provisionJudgeLogin's shape.
 */
export async function provisionAdminLogin(params: { email: string; name: string; roleId: string | null; roleName: string | null; actor: ActorInfo; request: RequestMeta }) {
  const { email, name, roleId, roleName } = params;
  const existingUser = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } } });

  function grant(userId: string, resetToken?: string) {
    return prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: userId, isAdmin: false },
        data: { isAdmin: true, adminRoleId: roleId, ...(resetToken ? { emailVerified: true } : {}) },
      });
      if (resetToken) {
        await tx.verification.create({
          data: {
            id: randomUUID(),
            identifier: `reset-password:${resetToken}`,
            value: userId,
            expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_SECONDS * 1000),
          },
        });
      }
      await logActivity(tx, {
        action: "admin.access_granted",
        actor: params.actor,
        entityType: "User",
        entityId: updated.id,
        summary: `Superadmin ${params.actor.name} granted admin access to ${updated.email}${roleName ? " as " + roleName : ""}.`,
        request: params.request,
      });
      return updated;
    });
  }

  if (existingUser) {
    const updated = await grant(existingUser.id);

    await sendAdminAccessGranted({ name: updated.name, email: updated.email, roleName }).catch((err) =>
      console.error("Failed to send admin access granted email", err),
    );

    return { user: updated, linkedExisting: true as const };
  }

  const tempPassword = generateTempPassword();
  const signUpResult = await auth.api.signUpEmail({
    body: { name, email, password: tempPassword } as never,
  });
  const userId = (signUpResult as { user: { id: string } }).user.id;

  try {
    const resetToken = randomBytes(18).toString("base64url");
    const updated = await grant(userId, resetToken);
    const resetUrl = `${getSiteUrl()}/api/auth/reset-password/${resetToken}?callbackURL=${encodeURIComponent("/reset-password")}`;

    await sendAdminLoginInvite({ name, email, roleName, resetUrl }).catch((err) =>
      console.error("Failed to send admin login invite email", err),
    );

    return { user: updated, linkedExisting: false as const };
  } catch (err) {
    console.error("Admin provisioning failed after signup.");
    await prisma.user.delete({ where: { id: userId, isAdmin: false } }).catch(() => {});
    throw err;
  }
}
