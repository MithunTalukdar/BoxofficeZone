import { randomUUID } from "node:crypto";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { twoFactor } from "better-auth/plugins";
import type { ClientSession, Db, MongoClient } from "mongodb";
import type { ChannelAction } from "@/lib/admin-auth";
import type { AdminNavSection } from "@/app/admin/components/types";
import { sendEmail } from "@/lib/email";
import { twoFactorOtpEmail, resetPasswordEmail } from "@/lib/email-templates";
import type { BozDoc } from "./decimal";

export interface MongoUserRecord extends BozDoc {
  id: string;
  name?: string | null;
  email: string;
  role?: string;
  hasOrganizerAccount?: boolean;
  hasJudgeAccess?: boolean;
  isAdmin?: boolean;
  isSuperAdmin?: boolean;
  adminRoleId?: string | null;
  suspended?: boolean;
  deletionScheduledAt?: Date | null;
}

export async function findUserById(db: Db, userId: string, session?: ClientSession): Promise<MongoUserRecord | null> {
  return db.collection<MongoUserRecord>("user").findOne({ _id: userId }, { session });
}

export async function findUserByEmail(db: Db, email: string, session?: ClientSession): Promise<MongoUserRecord | null> {
  return db.collection<MongoUserRecord>("user").findOne({ email: email.trim().toLowerCase() }, { session });
}

// Mirrors src/lib/admin-auth.ts requireChannelPermission() 1:1 on MongoDB.
export async function checkAdminChannelPermission(
  db: Db,
  user: Pick<MongoUserRecord, "suspended" | "isAdmin" | "isSuperAdmin" | "adminRoleId"> | null | undefined,
  channel: AdminNavSection,
  action: ChannelAction,
): Promise<{ allowed: boolean; reason: "unauthenticated" | "forbidden" | "ok" }> {
  if (!user) return { allowed: false, reason: "unauthenticated" };
  if (user.suspended || !user.isAdmin) return { allowed: false, reason: "forbidden" };
  if (user.isSuperAdmin || !user.adminRoleId) return { allowed: true, reason: "ok" };

  const perm = await db.collection<BozDoc>("admin_role_permission").findOne({
    roleId: user.adminRoleId,
    channel,
  });
  const ok = perm?.canView
    ? action === "view"
      ? Boolean(perm.canView)
      : action === "edit"
        ? Boolean(perm.canEdit)
        : Boolean(perm.canDelete)
    : false;
  return { allowed: ok, reason: ok ? "ok" : "forbidden" };
}

export async function revokeSessionsForUser(db: Db, userId: string, session?: ClientSession): Promise<number> {
  const res = await db.collection<BozDoc>("session").deleteMany({ userId }, { session });
  return res.deletedCount;
}

export interface MongoActivityLogInput {
  actorId?: string | null;
  actorRole: string;
  actorName?: string | null;
  actorEmail?: string | null;
  action: string;
  category: string;
  entityType?: string | null;
  entityId?: string | null;
  metadata?: Record<string, unknown> | null;
  summary: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export async function logActivityMongo(db: Db, input: MongoActivityLogInput, session?: ClientSession) {
  const id = randomUUID();
  const doc = {
    _id: id,
    id,
    actorId: input.actorId ?? null,
    actorRole: input.actorRole,
    actorName: input.actorName ?? null,
    actorEmail: input.actorEmail ?? null,
    action: input.action,
    category: input.category,
    entityType: input.entityType ?? null,
    entityId: input.entityId ?? null,
    metadata: input.metadata ?? null,
    summary: input.summary,
    ipAddress: input.ipAddress ?? null,
    userAgent: input.userAgent ?? null,
    createdAt: new Date(),
  };
  await db.collection<BozDoc>("activity_log").insertOne(doc, { session });
  return doc;
}

// Phase 2 Better Auth instance backed by MongoDB Atlas replica-set transactions.
// Keeps string IDs compatible with snapshots migrated by scripts/boz-mongo.mjs
// and preserves cookieCache: false + exact user/session RBAC fields.
export function createMongoAuth(
  db: Db,
  client: MongoClient,
  opts: { baseURL?: string; secret?: string; sendMails?: boolean } = {},
) {
  const sendMails = opts.sendMails ?? true;
  return betterAuth({
    baseURL: opts.baseURL ?? process.env.BETTER_AUTH_URL,
    secret: opts.secret ?? process.env.BETTER_AUTH_SECRET,
    database: mongodbAdapter(db, {
      client,
      transaction: true,
    }),
    advanced: {
      database: {
        generateId: () => randomUUID(),
      },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        if (!sendMails) return;
        await sendEmail({
          to: user.email,
          subject: "Set your BoxOfficeZone password",
          html: resetPasswordEmail(url),
        });
      },
    },
    user: {
      additionalFields: {
        role: { type: "string", required: false, defaultValue: "creator", input: false },
        phone: { type: "string", required: false, input: true },
        creatorMembership: { type: "string", required: false, defaultValue: "free", input: false },
        organizerMembership: { type: "string", required: false, defaultValue: "free", input: false },
        hasOrganizerAccount: { type: "boolean", required: false, defaultValue: false, input: false },
        hasJudgeAccess: { type: "boolean", required: false, defaultValue: false, input: false },
        isAdmin: { type: "boolean", required: false, defaultValue: false, input: false },
        isSuperAdmin: { type: "boolean", required: false, defaultValue: false, input: false },
        adminRoleId: { type: "string", required: false, input: false },
        suspended: { type: "boolean", required: false, defaultValue: false, input: false },
        recoveryEmail: { type: "string", required: false, input: false },
      },
    },
    session: {
      cookieCache: { enabled: false },
      additionalFields: {
        impersonatedBy: { type: "string", required: false, input: false },
      },
    },
    plugins: [
      twoFactor({
        skipVerificationOnEnable: true,
        otpOptions: {
          period: 5,
          async sendOTP({ user, otp }) {
            if (!sendMails) return;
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
}
