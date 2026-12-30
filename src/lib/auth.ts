import { betterAuth } from "better-auth";
import { phoneLoginEmail } from "@/lib/server/phone-login";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { twoFactor } from "better-auth/plugins";
import { impersonation } from "@/lib/auth-impersonation-plugin";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { isMongoDriverEnabled, createMongoPrismaClient } from "@/lib/mongodb";
import { sendEmail } from "@/lib/email";
import { twoFactorOtpEmail, resetPasswordEmail } from "@/lib/email-templates";
import { logActivity, roleFromUser } from "@/lib/activity-log";

// The local PGlite socket multiplexes a single database session. Let pg
// queue queries on that session instead of interleaving prepared statements.
const localPglite = process.env.BOZ_LOCAL_PGLITE === "1";
const useMongoDriver = isMongoDriverEnabled();
const devGlobal = globalThis as typeof globalThis & { boxOfficePrisma?: PrismaClient };
export const prisma = devGlobal.boxOfficePrisma ?? (
  useMongoDriver
    ? (createMongoPrismaClient() as unknown as PrismaClient)
    : new PrismaClient({
        adapter: new PrismaPg({
          connectionString: process.env.DATABASE_URL,
          ...(localPglite ? { max: 1, idleTimeoutMillis: 60_000 } : {}),
        }),
      })
);
if (process.env.NODE_ENV === "development" || localPglite) devGlobal.boxOfficePrisma = prisma;

// Pulls IP/UA off a better-auth endpoint context via its getHeader() accessor
// (safe to call even when the context has no request attached — it just
// returns null), rather than requiring a full Headers object.
function authRequestMeta(context: { getHeader: (key: string) => string | null } | null) {
  if (!context) return undefined;
  const forwardedFor = context.getHeader("x-forwarded-for");
  return {
    ipAddress: forwardedFor?.split(",")[0]?.trim() || context.getHeader("x-real-ip"),
    userAgent: context.getHeader("user-agent"),
  };
}

const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
const google = clientId && clientSecret ? { clientId, clientSecret } : null;

export const auth = betterAuth({
  // In dev the app is reached over multiple hosts (localhost, the LAN/dev-box
  // IP, whichever port Next.js happens to bind since 3000 is often already
  // taken) — trust those origins for the CSRF-style origin check so sign-in
  // isn't rejected with FORBIDDEN just because the request came in over an
  // IP:port other than the one baked into BETTER_AUTH_URL.
  trustedOrigins: process.env.NODE_ENV === "production" ? undefined : [
    "http://localhost:*",
    "http://127.0.0.1:*",
    "http://[::1]:*",
    "http://87.76.191.31:*",
    "http://192.168.0.159:*",
  ],
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-in/social" && ctx.body?.provider === "google" && !google) {
        throw new APIError("SERVICE_UNAVAILABLE", { message: "Google sign-in is unavailable. Please use email sign-in." });
      }
      if (ctx.path !== "/sign-in/email" || typeof ctx.body?.email !== "string") return;
      const login = ctx.body.email.trim();
      if (login.includes("@")) {
        return login === ctx.body.email ? undefined : { context: { body: { ...ctx.body, email: login } } };
      }
      const email = await phoneLoginEmail(prisma, login);
      if (!email) throw new APIError("UNAUTHORIZED", { message: "Invalid email or password" });
      return { context: { body: { ...ctx.body, email } } };
    }),
  },
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    revokeSessionsOnPasswordReset: true,
    onPasswordReset: async ({ user }) => {
      await prisma.verification.deleteMany({
        where: { value: user.id, identifier: { startsWith: "reset-password:" } },
      });
    },
    // Powers both a normal "forgot password" from the login form and the
    // first-password-set link a brand-new creator account gets after the
    // no-login quick-project flow — same underlying primitive either way.
    sendResetPassword: async ({ user, url, token }) => {
      await prisma.verification.deleteMany({
        where: {
          value: user.id,
          identifier: { startsWith: "reset-password:", not: "reset-password:" + token },
        },
      });
      await sendEmail({
        to: user.email,
        subject: "Set your BoxOfficeZone password",
        html: resetPasswordEmail(url),
      });
    },
  },
  socialProviders: google ? { google } : {},
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "creator",
        input: false,
      },
      phone: {
        type: "string",
        required: false,
        input: true,
      },
      creatorMembership: {
        type: "string",
        required: false,
        defaultValue: "free",
        input: false,
      },
      organizerMembership: {
        type: "string",
        required: false,
        defaultValue: "free",
        input: false,
      },
      hasOrganizerAccount: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
      hasJudgeAccess: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
      isAdmin: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
      isSuperAdmin: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
      adminRoleId: {
        type: "string",
        required: false,
        input: false,
      },
      suspended: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
      // Set only through the password-gated /api/v1/account/recovery-email
      // route below — never directly editable via the update-user endpoint.
      recoveryEmail: {
        type: "string",
        required: false,
        input: false,
      },
    },
  },
  session: {
    // Deliberately off: the cache copies the whole user row (incl. `image`)
    // into cookies, and an oversized value blew past the header limit (431)
    // and locked the account out. Sessions are read from the DB instead.
    cookieCache: {
      enabled: false,
    },
    additionalFields: {
      // Present only on a session created by /impersonate/start — holds the
      // impersonating admin's user id. Surfacing it here (instead of just on
      // the raw DB row) is what lets the client-side "Impersonating…" banner
      // detect the state via a normal getSession() call.
      impersonatedBy: {
        type: "string",
        required: false,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user, context) => {
          await logActivity(prisma, {
            action: "auth.signup",
            actor: { id: user.id, role: "user", name: user.name, email: user.email },
            entityType: "User",
            entityId: user.id,
            summary: `${user.name || user.email} signed up.`,
            request: authRequestMeta(context),
          }).catch((err) => console.error("Failed to log auth.signup:", err));

          const { checkAndGrantForUser } = await import("@/lib/server/auto-membership");
          await checkAndGrantForUser(user.id).catch((err) => console.error("Failed to check auto-membership on signup:", err));

          // A User-Agent means this was a real browser sign-up (the account
          // form or Google) — not an internal `auth.api.signUpEmail` call for a
          // judge / admin / quick-project account, which each send their own
          // onboarding mail.
          if (context?.getHeader("user-agent")) {
            const { sendWelcomeEmail } = await import("@/lib/server/account-emails");
            await sendWelcomeEmail({ email: user.email, name: user.name, kind: "creator" }).catch((err) =>
              console.error("Failed to send creator welcome email:", err),
            );
          }
        },
      },
    },
    session: {
      create: {
        // An account that's scheduled for deletion is locked until it's recovered from the emailed link.
        before: async (session) => {
          if ((session as { impersonatedBy?: string | null }).impersonatedBy) return;
          const u = await prisma.user.findUnique({ where: { id: session.userId }, select: { deletionScheduledAt: true, suspended: true } });
          if (!u || u.suspended) throw new APIError("FORBIDDEN", { message: "Account unavailable." });
          if (u.deletionScheduledAt) {
            throw new APIError("FORBIDDEN", {
              message: "This account is scheduled for deletion. Use the recovery link we emailed you to restore it.",
            });
          }
        },
        after: async (session, context) => {
          // Impersonation sessions (see src/lib/auth-impersonation-plugin.ts)
          // go through this same internalAdapter.createSession() path, but
          // they aren't a real sign-in by the target user — skip the signin
          // log entry and "new login" email, which would otherwise leak the
          // admin's IP/user-agent to the impersonated user as their own.
          if ((session as { impersonatedBy?: string | null }).impersonatedBy) return;
          const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { name: true, email: true, isAdmin: true, hasOrganizerAccount: true, role: true },
          });
          await logActivity(prisma, {
            action: "auth.signin",
            actor: { id: session.userId, role: roleFromUser(user), name: user?.name, email: user?.email },
            entityType: "User",
            entityId: session.userId,
            summary: `${user?.name || user?.email || "A user"} signed in.`,
            request: authRequestMeta(context),
          }).catch((err) => console.error("Failed to log auth.signin:", err));

          const ua = context?.getHeader("user-agent");
          if (ua && user?.email) {
            // Respect the login-alert toggle on whichever dashboard(s) apply:
            // "Account Activity" (creator) and "Account & Security Alerts"
            // (organizer). Either one turned off suppresses the mail.
            const { isNotificationCategoryEnabled } = await import("@/lib/notification-preferences");
            const [creatorOk, organizerOk] = await Promise.all([
              isNotificationCategoryEnabled(prisma, session.userId, "creator", "account"),
              user.hasOrganizerAccount
                ? isNotificationCategoryEnabled(prisma, session.userId, "organizer", "system_alerts")
                : Promise.resolve(true),
            ]);
            if (creatorOk && organizerOk) {
              const meta = authRequestMeta(context);
              // Fire-and-forget: this hits the Resend API and must never block
              // the sign-in response on a slow/rate-limited/suppressed send.
              import("@/lib/server/account-emails")
                .then(({ sendNewLoginEmail }) =>
                  sendNewLoginEmail({
                    email: user.email,
                    name: user.name,
                    ipAddress: meta?.ipAddress ?? null,
                    userAgent: ua,
                  }),
                )
                .catch((err) => console.error("Failed to send new-login email:", err));
            }
          }
        },
      },
    },
  },
  plugins: [
    impersonation(),
    twoFactor({
      // Email OTP has no client-side secret to sync, so there's nothing to
      // confirm at setup time the way a TOTP app's QR code needs verifying —
      // enabling only requires the user's password, and the OTP challenge
      // happens on every subsequent sign-in instead.
      skipVerificationOnEnable: true,
      otpOptions: {
        period: 5,
        async sendOTP({ user, otp }) {
          await sendEmail({
            to: user.email,
            subject: "Your BoxOfficeZone verification code",
            html: twoFactorOtpEmail(otp),
          });
        },
      },
    }),
  ],
});
