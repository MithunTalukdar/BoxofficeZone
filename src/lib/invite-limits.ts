export type InvitePlan = "pro" | "premium";

// Standard (free) organizers can't use Invite to Submit at all. Pro/Premium
// get a usage cap that depends on their billing cycle — checked as a
// trailing window (last 30 days for monthly, last 365 for annual) rather
// than a calendar-month boundary, so it can't be gamed by inviting a burst
// of projects right before the 1st.
export const INVITE_LIMITS: Record<InvitePlan, Record<"monthly" | "annual", number>> = {
  pro: { monthly: 30, annual: 600 },
  premium: { monthly: 90, annual: 2000 },
};

export const INVITE_WINDOW_DAYS: Record<"monthly" | "annual", number> = {
  monthly: 30,
  annual: 365,
};

export function isInvitePlan(planId: string | null | undefined): planId is InvitePlan {
  return planId === "pro" || planId === "premium";
}
