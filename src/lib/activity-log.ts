import type { PrismaClient, Prisma } from "@/generated/prisma/client";

type LogClient = PrismaClient | Prisma.TransactionClient;

export type ActivityCategory = "auth" | "purchase" | "festival" | "submission" | "wallet" | "moderation" | "hosting";
export type ActorRole = "organizer" | "creator" | "user" | "admin" | "system";

// One flat, discoverable list of every action this app logs, so a future
// call site copies an existing key's shape instead of inventing a fresh
// naming scheme. Extend this list — don't stringly-type actions inline at
// call sites — that's what keeps the admin filter dropdown's "action type"
// options and this table in sync.
export const ACTIVITY_ACTIONS = {
  "auth.signup": "auth",
  "auth.signin": "auth",
  "account.delete": "auth",
  "account.delete_request": "auth",
  "account.recover": "auth",
  "ticket.purchase": "purchase",
  "streaming_plan.purchase": "purchase",
  "donation.purchase": "purchase",
  "membership.purchase": "purchase",
  "invite_credits.purchase": "purchase",
  "marketing.booking": "purchase",
  "prize.award": "wallet",
  "ticket.manual_sale": "purchase",
  "ticket.manual_refund": "wallet",
  "wallet.debit": "wallet",
  "membership.cancel_request": "purchase",
  "membership.cancel_approve": "purchase",
  "membership.cancel_reject": "purchase",
  "membership.downgrade": "purchase",
  "marketing.booking_approve": "purchase",
  "marketing.booking_reject": "purchase",
  "marketing.booking_auto_refund": "wallet",
  "refund.request": "wallet",
  "refund.organizer_approve": "wallet",
  "refund.organizer_reject": "wallet",
  "refund.gateway_webhook": "wallet",
  "admin.ticket_refund": "wallet",
  "payout.request": "wallet",
  "payout.generate": "wallet",
  "payout.approve": "wallet",
  "payout.reject": "wallet",
  "payout.paid": "wallet",
  "creator_payout.request": "wallet",
  "creator_payout.approve": "wallet",
  "creator_payout.reject": "wallet",
  "creator_payout.paid": "wallet",
  "festival.create": "festival",
  "festival.update": "festival",
  "festival.approve": "festival",
  "festival.reject": "festival",
  "festival.suspend": "festival",
  "festival.unsuspend": "festival",
  "submission.create": "submission",
  "submission.student_id_review": "submission",
  "wallet.adjust": "wallet",
  "hosting.screening_access_verified": "hosting",
  "admin.user_suspend": "moderation",
  "admin.user_unsuspend": "moderation",
  "admin.user_edit": "moderation",
  "admin.activity_logs_clear": "moderation",
  "admin.auto_membership_update": "moderation",
  "auto_membership.granted": "purchase",
  "admin.membership_gifted": "purchase",
  "admin.role_create": "moderation",
  "admin.plan_access_update": "moderation",
  "admin.home_capacity": "moderation",
  "admin.role_update": "moderation",
  "admin.role_delete": "moderation",
  "admin.access_granted": "moderation",
  "admin.access_updated": "moderation",
  "admin.access_revoked": "moderation",
  "festival.archive_reset": "festival",
  "admin.storage_grant": "hosting",
  "admin.creator_storage_grant": "hosting",
  "admin.creator_storage_settings_update": "hosting",
  "admin.screening_suspend": "hosting",
  "admin.screening_unsuspend": "hosting",
  "admin.screening_delete": "hosting",
  "admin.screening_video_delete": "hosting",
  "admin.screening_notice": "hosting",
  "admin.project_suspend": "moderation",
  "admin.project_unsuspend": "moderation",
  "admin.project_edit": "moderation",
  "admin.project_delete": "moderation",
  "admin.creator_profile_edit": "moderation",
  "admin.project_video_delete": "moderation",
  "admin.project_notice": "moderation",
  "admin.finance_ticket_fee_update": "wallet",
  "admin.finance_submission_fee_update": "wallet",
  "admin.finance_payment_processing_update": "wallet",
  "admin.finance_protection_fee_update": "wallet",
  "admin.cart_suggestions_update": "festival",
  "admin.finance_refund_cutoff_update": "wallet",
  "admin.refund_request_approve": "wallet",
  "admin.refund_request_reject": "wallet",
  "admin.finance_on_demand_payout_update": "wallet",
  "admin.finance_organizer_fee_override": "wallet",
  "admin.commercial_policy_update": "moderation",
  "admin.pricing_membership_update": "wallet",
  "admin.pricing_membership_reset": "wallet",
  "admin.pricing_streaming_update": "wallet",
  "admin.pricing_streaming_reset": "wallet",
  "admin.plan_limits_update": "moderation",
  "admin.invite_credit_plans_update": "wallet",
  "admin.invite_limits_update": "moderation",
  "admin.impersonate_start": "moderation",
  "admin.impersonate_stop": "moderation",
} as const satisfies Record<string, ActivityCategory>;

export type ActivityAction = keyof typeof ACTIVITY_ACTIONS;

export type ActorInfo = { id: string | null; role: ActorRole; name?: string | null; email?: string | null };
export type RequestMeta = { ipAddress: string | null; userAgent: string | null };

export async function logActivity(
  client: LogClient,
  params: {
    action: ActivityAction;
    actor: ActorInfo;
    entityType?: string;
    entityId?: string;
    summary: string;
    metadata?: Record<string, unknown>;
    request?: RequestMeta;
  },
) {
  return client.activityLog.create({
    data: {
      action: params.action,
      category: ACTIVITY_ACTIONS[params.action],
      actorId: params.actor.id,
      actorRole: params.actor.role,
      actorName: params.actor.name ?? null,
      actorEmail: params.actor.email ?? null,
      entityType: params.entityType ?? null,
      entityId: params.entityId ?? null,
      summary: params.summary,
      metadata: params.metadata ? (params.metadata as Prisma.InputJsonValue) : undefined,
      ipAddress: params.request?.ipAddress ?? null,
      userAgent: params.request?.userAgent ?? null,
    },
  });
}

// Pulls IP/UA out of a route handler's own `headers()` result — call once
// per request and pass the same object to every logActivity() call in that
// handler.
export function requestMeta(h: Headers): RequestMeta {
  const forwardedFor = h.get("x-forwarded-for");
  return {
    ipAddress: forwardedFor?.split(",")[0]?.trim() || h.get("x-real-ip") || null,
    userAgent: h.get("user-agent"),
  };
}

// Derives ActorRole from User flags using the same precedence used
// throughout the admin panels: admin > organizer > creator > user.
export function roleFromUser(
  user: { role?: string | null; isAdmin?: boolean | null; hasOrganizerAccount?: boolean | null } | null | undefined,
): ActorRole {
  if (!user) return "user";
  if (user.isAdmin) return "admin";
  if (user.hasOrganizerAccount || user.role === "organizer") return "organizer";
  if (user.role === "creator") return "creator";
  return "user";
}

// For call sites that only have a user id (e.g. the payout state machines,
// which are handed an adminId rather than a session) — looks the name/email
// up so the log row still reads as a person, not a bare id.
export async function actorFromUserId(client: LogClient, id: string, role?: ActorRole): Promise<ActorInfo> {
  const u = await client.user.findUnique({
    where: { id },
    select: { name: true, email: true, role: true, isAdmin: true, hasOrganizerAccount: true },
  });
  return { id, role: role ?? roleFromUser(u), name: u?.name ?? null, email: u?.email ?? null };
}

// Every "someone asked for their money back" flow (ticket/submission/
// donation/marketing refunds) logs the same shape, so it's one helper.
export function logRefundRequested(
  client: LogClient,
  p: {
    actor: ActorInfo;
    entityType: string;
    entityId: string;
    amount: number;
    currency: string;
    gateway?: string | null;
    reason?: string | null;
    request?: RequestMeta;
  },
) {
  return logActivity(client, {
    action: "refund.request",
    actor: p.actor,
    entityType: p.entityType,
    entityId: p.entityId,
    summary: `${p.actor.name || "A user"} requested a refund/cancellation for a ${p.entityType} (${p.currency} ${p.amount.toFixed(2)}).`,
    metadata: { amount: p.amount, currency: p.currency, gateway: p.gateway ?? null, reason: p.reason ?? null },
    request: p.request,
  });
}
