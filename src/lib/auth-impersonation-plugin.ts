import { z } from "zod";
import { APIError, createAuthEndpoint, createAuthMiddleware, getAuthoritativeSessionFromCtx, getSessionFromCtx } from "better-auth/api";
import { deleteSessionCookie, expireCookie, setSessionCookie } from "better-auth/cookies";
import { parseSessionOutput, parseUserOutput } from "better-auth/db";

// Impersonation session lasts 1 hour, same as better-auth's own admin
// plugin default — short enough that a forgotten "stop impersonating"
// doesn't leave an admin silently logged in as someone else for long.
const IMPERSONATION_DURATION_SEC = 60 * 60;

type ImpersonationCapableUser = {
  id: string;
  name: string;
  email: string;
  suspended?: boolean;
  isAdmin?: boolean;
  isSuperAdmin?: boolean;
  adminRoleId?: string | null;
};

// Superadmins always can. A "legacy" full-access admin (isAdmin=true, no
// role assigned — see prisma/schema.prisma User.adminRoleId comment) always
// can too, same as they bypass every other channel permission check.
// Role-restricted admins need their AdminRole's canImpersonate flag, which
// only a superadmin can turn on (AdminRolesPanel).
async function callerCanImpersonate(user: ImpersonationCapableUser): Promise<boolean> {
  if (user.suspended) return false;
  if (user.isSuperAdmin) return true;
  if (!user.isAdmin) return false;
  if (!user.adminRoleId) return true;
  const { prisma } = await import("@/lib/auth");
  const role = await prisma.adminRole.findUnique({ where: { id: user.adminRoleId }, select: { canImpersonate: true } });
  return !!role?.canImpersonate;
}

const requireSessionMiddleware = createAuthMiddleware(async (ctx) => {
  const session = await getAuthoritativeSessionFromCtx(ctx);
  if (!session) throw new APIError("UNAUTHORIZED");
  return { session };
});

/**
 * Custom better-auth plugin: lets a permitted admin start/stop an
 * impersonation session for a creator/organizer account, so the admin panel
 * can offer an "Access" button on the Creators/Festivals lists. Deliberately
 * separate from better-auth's built-in `admin` plugin — that plugin keys
 * admin-ness off `user.role`, which this app already uses for
 * creator/organizer/judge, not admin tiering (see User.isAdmin/isSuperAdmin
 * in prisma/schema.prisma and src/lib/admin-auth.ts).
 */
export const impersonation = () => ({
  id: "impersonation" as const,
  endpoints: {
    impersonateStart: createAuthEndpoint(
      "/impersonate/start",
      {
        method: "POST",
        body: z.object({ userId: z.coerce.string() }),
        use: [requireSessionMiddleware],
      },
      async (ctx) => {
        const actor = ctx.context.session.user as ImpersonationCapableUser;
        if (!(await callerCanImpersonate(actor))) {
          throw new APIError("FORBIDDEN", { message: "You don't have permission to impersonate users." });
        }
        if (ctx.body.userId === actor.id) {
          throw new APIError("BAD_REQUEST", { message: "You can't impersonate yourself." });
        }

        const targetUser = await ctx.context.internalAdapter.findUserById(ctx.body.userId);
        if (!targetUser) throw new APIError("NOT_FOUND", { message: "User not found." });
        if ((targetUser as unknown as ImpersonationCapableUser).isAdmin || (targetUser as unknown as ImpersonationCapableUser).isSuperAdmin) {
          throw new APIError("FORBIDDEN", { message: "You can't impersonate an admin account." });
        }

        const session = await ctx.context.internalAdapter.createSession(
          targetUser.id,
          true,
          { impersonatedBy: actor.id, expiresAt: new Date(Date.now() + IMPERSONATION_DURATION_SEC * 1000) },
          true,
        );
        if (!session) throw new APIError("INTERNAL_SERVER_ERROR", { message: "Failed to create impersonation session." });

        // Stash the admin's own session token (and remember-me flag) in a
        // separate signed cookie so /impersonate/stop can restore it —
        // mirrors better-auth's own admin plugin's impersonate-user flow.
        deleteSessionCookie(ctx);
        const dontRememberMeCookie = await ctx.getSignedCookie(ctx.context.authCookies.dontRememberToken.name, ctx.context.secret);
        const adminCookieProp = ctx.context.createAuthCookie("admin_session");
        await ctx.setSignedCookie(
          adminCookieProp.name,
          `${ctx.context.session.session.token}:${dontRememberMeCookie || ""}`,
          ctx.context.secret,
          ctx.context.authCookies.sessionToken.attributes,
        );
        await setSessionCookie(ctx, { session, user: targetUser }, true);

        const { prisma } = await import("@/lib/auth");
        const { logActivity } = await import("@/lib/activity-log");
        await logActivity(prisma, {
          action: "admin.impersonate_start",
          actor: { id: actor.id, role: "admin", name: actor.name, email: actor.email },
          entityType: "User",
          entityId: targetUser.id,
          summary: `${actor.name || actor.email} started impersonating ${targetUser.name || targetUser.email}.`,
          request: {
            ipAddress: ctx.headers?.get("x-forwarded-for")?.split(",")[0]?.trim() || ctx.headers?.get("x-real-ip") || null,
            userAgent: ctx.headers?.get("user-agent") || null,
          },
        }).catch((err: unknown) => console.error("Failed to log admin.impersonate_start:", err));

        return ctx.json({ user: parseUserOutput(ctx.context.options, targetUser) });
      },
    ),
    impersonateStop: createAuthEndpoint(
      "/impersonate/stop",
      { method: "POST", requireHeaders: true },
      async (ctx) => {
        const session = await getSessionFromCtx(ctx);
        if (!session) throw new APIError("UNAUTHORIZED");
        if (!session.session.impersonatedBy) {
          throw new APIError("BAD_REQUEST", { message: "You are not impersonating anyone." });
        }

        const adminCookieProp = ctx.context.createAuthCookie("admin_session");
        const adminCookie = await ctx.getSignedCookie(adminCookieProp.name, ctx.context.secret);
        if (!adminCookie) throw new APIError("INTERNAL_SERVER_ERROR", { message: "Failed to find admin session." });
        const [adminSessionToken, dontRememberMeCookie] = adminCookie.split(":");
        const adminSession = await ctx.context.internalAdapter.findSession(adminSessionToken);
        if (!adminSession || adminSession.session.userId !== session.session.impersonatedBy) {
          throw new APIError("INTERNAL_SERVER_ERROR", { message: "Failed to find admin session." });
        }

        await ctx.context.internalAdapter.deleteSession(session.session.token);
        await setSessionCookie(ctx, adminSession, !!dontRememberMeCookie);
        expireCookie(ctx, adminCookieProp);

        const { prisma } = await import("@/lib/auth");
        const { logActivity } = await import("@/lib/activity-log");
        await logActivity(prisma, {
          action: "admin.impersonate_stop",
          actor: { id: adminSession.user.id, role: "admin", name: adminSession.user.name, email: adminSession.user.email },
          entityType: "User",
          entityId: session.user.id,
          summary: `${adminSession.user.name || adminSession.user.email} stopped impersonating ${session.user.name || session.user.email}.`,
        }).catch((err: unknown) => console.error("Failed to log admin.impersonate_stop:", err));

        return ctx.json({
          user: parseUserOutput(ctx.context.options, adminSession.user),
          session: parseSessionOutput(ctx.context.options, adminSession.session),
        });
      },
    ),
  },
});
