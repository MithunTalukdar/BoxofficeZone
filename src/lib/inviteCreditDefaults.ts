export type InviteCreditPlanDef = {
  credits: number;
  monthlyPrice: number;
  annualPrice: number;
};

// Hardcoded fallback pack tiers for Submitter Invite Credits — used until an
// admin customizes them via the admin Invite Credits panel. See
// src/lib/server/inviteCredits.ts getInviteCreditPlans().
export const INVITE_CREDIT_PLAN_DEFAULTS: InviteCreditPlanDef[] = [
  { credits: 30, monthlyPrice: 18, annualPrice: 32 },
  { credits: 70, monthlyPrice: 42, annualPrice: 59 },
  { credits: 150, monthlyPrice: 90, annualPrice: 105 },
  { credits: 320, monthlyPrice: 115, annualPrice: 130 },
  { credits: 550, monthlyPrice: 135, annualPrice: 149 },
];
