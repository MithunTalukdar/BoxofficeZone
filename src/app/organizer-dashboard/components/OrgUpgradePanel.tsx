"use client";

import { useEffect, useMemo, useState } from "react";
import { PLAN_PRICING, type PlanPricingTable } from "@/lib/membership";
import { PLAN_FEATURE_DEFAULTS, PLAN_CARD_DEFAULTS, type PlanCardFeatures, type PlanFeatureComparisonRow } from "@/lib/planFeatureDefaults";
import { MembershipBadge } from "@/components/MembershipBadge";
import { planMoney } from "@/lib/plan-display";
import { PlanDisplayControls, PlanPrice, usePlanCurrency } from "@/components/PlanDisplay";

export type OrgPlanId = "free" | "pro" | "premium";
export type OrgBilling = "monthly" | "annual";

interface OrgPlanDef {
  id: OrgPlanId;
  name: string;
  tagline: string;
  price: { monthly: number; annual: number };
  color: string;
  glow: string;
  badgeClass: string;
  features: string[];
}

// Organizer membership prices are admin-editable and can differ from the
// creator prices — see the admin Pricing panel and GET
// /api/v1/pricing/membership?role=organizer.
export function useOrganizerPlanPricing(): PlanPricingTable {
  const [pricing, setPricing] = useState<PlanPricingTable>(PLAN_PRICING);
  useEffect(() => {
    fetch("/api/v1/pricing/membership?role=organizer")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => { if (json?.data) setPricing(json.data); })
      .catch(() => {});
  }, []);
  return pricing;
}

export function buildOrgPlans(price: PlanPricingTable): Record<OrgPlanId, OrgPlanDef> {
  return {
  free: {
    id: "free",
    name: "Standard",
    tagline: "Free membership",
    price: price.free,
    color: "border-slate-200 dark:border-slate-700",
    glow: "",
    badgeClass: "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300",
    features: PLAN_CARD_DEFAULTS.organizer.free,
  },
  pro: {
    id: "pro",
    name: "Pro",
    tagline: "Most popular for growing festivals",
    price: price.pro,
    color: "border-primary",
    glow: "shadow-primary/15",
    badgeClass: "bg-primary text-white",
    features: PLAN_CARD_DEFAULTS.organizer.pro,
  },
  premium: {
    id: "premium",
    name: "Premium",
    tagline: "Best value — everything, unlocked",
    price: price.premium,
    color: "border-amber-400",
    glow: "shadow-amber-400/20",
    badgeClass: "bg-gradient-to-r from-amber-500 to-orange-500 text-white",
    features: PLAN_CARD_DEFAULTS.organizer.premium,
  },
  };
}

// Back-compat static snapshot (hardcoded defaults) — components that only
// need names/features/colors, not live prices, can still use this directly.
export const ORG_PLANS: Record<OrgPlanId, OrgPlanDef> = buildOrgPlans(PLAN_PRICING);

const PLAN_ORDER: OrgPlanId[] = ["free", "pro", "premium"];

type InviteCreditQuota = {
  membershipRemaining: number;
  purchasedRemaining: number;
  totalRemaining: number;
};

// Powers the remaining-credits readout on this page — same unified ledger
// the invite-sending flow checks against (src/lib/server/inviteCredits.ts),
// so this always matches what actually happens when the organizer tries to
// invite a project.
function useInviteCreditQuota(): InviteCreditQuota | null {
  const [quota, setQuota] = useState<InviteCreditQuota | null>(null);
  useEffect(() => {
    fetch("/api/v1/organizer/invites")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => { if (json?.data) setQuota(json.data); })
      .catch(() => {});
  }, []);
  return quota;
}

// Admin-editable via the admin Plan Comparison panel — falls back to the
// hardcoded defaults until GET /api/v1/plan-comparison?role=organizer resolves.
function useOrgFeatureComparison(): PlanFeatureComparisonRow[] {
  const [rows, setRows] = useState<PlanFeatureComparisonRow[]>(PLAN_FEATURE_DEFAULTS.organizer);
  useEffect(() => {
    fetch("/api/v1/plan-comparison?role=organizer")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => { if (Array.isArray(json?.data) && json.data.length) setRows(json.data); })
      .catch(() => {});
  }, []);
  return rows;
}

// Admin-editable bullet lists for the plan cards (admin Plan Comparison panel) — defaults until
// GET /api/v1/plan-card-features?role=organizer resolves.
function useOrgPlanCards(): PlanCardFeatures {
  const [cards, setCards] = useState<PlanCardFeatures>(PLAN_CARD_DEFAULTS.organizer);
  useEffect(() => {
    fetch("/api/v1/plan-card-features?role=organizer")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => { if (json?.data?.free && json?.data?.pro && json?.data?.premium) setCards(json.data); })
      .catch(() => {});
  }, []);
  return cards;
}

function PlanIcon({ id, className = "w-5 h-5" }: { id: OrgPlanId; className?: string }) {
  if (id === "premium") {
    return (
      <svg className={className} fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
      </svg>
    );
  }
  if (id === "pro") {
    return (
      <svg className={className} fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    );
  }
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138z" />
    </svg>
  );
}

function ComparisonCell({ value }: { value: string }) {
  if (value === "Yes" || value === "Included") {
    return (
      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-500 mx-auto">
        <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      </span>
    );
  }
  if (value === "No") {
    return (
      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-300 dark:text-slate-600 mx-auto">
        <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </span>
    );
  }
  if (value === "Paid") {
    return <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">Paid Add-on</span>;
  }
  return <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">{value}</span>;
}

function PlanCard({
  plan,
  features,
  billing,
  isCurrent,
  isUpgrade,
  isDowngrade,
  daysRemaining,
  cancellationStatus,
  currency,
  rate,
  onSelect,
  onDowngrade,
  onCancel,
}: {
  plan: OrgPlanDef;
  features: string[];
  billing: OrgBilling;
  isCurrent: boolean;
  isUpgrade: boolean;
  isDowngrade: boolean;
  daysRemaining?: number | null;
  cancellationStatus?: "Pending" | "Rejected" | null;
  currency: string;
  rate: number;
  onSelect: () => void;
  onDowngrade?: () => void;
  onCancel?: () => void;
}) {
  const isPremium = plan.id === "premium";
  const isFree = plan.id === "free";

  return (
    <div className={`relative flex flex-col rounded-2xl border-2 p-5 bg-white dark:bg-slate-900 transition-all ${isCurrent ? plan.color : "border-slate-200 dark:border-slate-700"} ${isPremium ? `shadow-lg ${plan.glow}` : ""}`}>
      {isPremium && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-[10px] font-black px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white uppercase tracking-wide shadow">
          Best Value
        </span>
      )}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isPremium ? "bg-amber-400/15 text-amber-500" : isFree ? "bg-slate-200 dark:bg-slate-700 text-slate-500" : "bg-primary/10 text-accent"}`}>
            <PlanIcon id={plan.id} />
          </div>
          <div>
            {plan.id === "pro" || plan.id === "premium" ? (
              <MembershipBadge membership={plan.id === "pro" ? "Pro" : "Premium"} size="md" />
            ) : (
              <h2 className="text-lg font-black text-slate-800 dark:text-white leading-tight">{plan.name}</h2>
            )}
            <p className="text-[11px] text-slate-400 mt-0.5">{plan.tagline}</p>
          </div>
        </div>
        {isCurrent && daysRemaining !== null && daysRemaining !== undefined && (
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full bg-primary/10 text-accent dark:text-blue-400 shrink-0">
            <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {daysRemaining} {daysRemaining === 1 ? "day" : "days"}
          </span>
        )}
      </div>

      <PlanPrice price={plan.price} billing={billing} currency={currency} rate={rate} />

      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2.5">
        {isFree ? "What you get" : isCurrent ? "Your active benefits" : "What you'll unlock"}
      </p>
      <ul className="space-y-2 mb-6 flex-1">
        {features.map(f => (
          <li key={f} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
            <svg
              className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${isFree ? "text-slate-400" : isPremium ? "text-amber-500" : "text-accent"}`}
              fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            {f}
          </li>
        ))}
      </ul>

      {isCurrent ? (
        <div className="space-y-2">
          <button disabled className="w-full py-3 rounded-xl text-sm font-black border-2 border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 cursor-default flex items-center justify-center gap-1.5">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
            Current Plan
          </button>
          {!isFree && cancellationStatus === "Pending" ? (
            <div className="w-full py-2.5 rounded-xl text-xs font-bold border border-amber-300/50 dark:border-amber-500/30 bg-amber-400/10 text-amber-700 dark:text-amber-400 text-center flex items-center justify-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              Cancellation Requested — Pending Review
            </div>
          ) : !isFree && onCancel && (
            <button
              onClick={onCancel}
              className="w-full py-2.5 rounded-xl text-xs font-bold border border-red-200 dark:border-red-900/40 text-red-600 dark:text-red-400 hover:bg-red-500/5 transition-all"
            >
              Request Cancellation
            </button>
          )}
        </div>
      ) : isUpgrade ? (
        <button
          onClick={onSelect}
          className={`w-full py-3 rounded-xl text-sm font-black transition-all text-white ${isPremium ? "bg-gradient-to-r from-amber-500 to-orange-500 hover:opacity-90" : "bg-primary hover:bg-primary/90"}`}
        >
          Upgrade to {plan.name} — {planMoney(plan.price[billing], currency, rate)}/mo
        </button>
      ) : isDowngrade && !isFree ? (
        <button
          onClick={onDowngrade}
          className="w-full py-3 rounded-xl text-sm font-black border-2 border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
        >
          Downgrade to {plan.name}
        </button>
      ) : (
        <button disabled className="w-full py-3 rounded-xl text-sm font-black border-2 border-slate-200 dark:border-slate-700 text-slate-400 cursor-default">
          {isFree ? "Included in every plan" : "Included Below"}
        </button>
      )}
    </div>
  );
}

export default function OrgUpgradePanel({
  membership,
  membershipBilling,
  daysRemaining = null,
  cancellationStatus = null,
  onSelectPlan,
  onCancelMembership,
  onDowngradeToPro,
  onBuyInviteCredits,
}: {
  membership?: "Pro" | "Premium";
  membershipBilling?: OrgBilling;
  daysRemaining?: number | null;
  cancellationStatus?: "Pending" | "Rejected" | null;
  onSelectPlan: (planId: OrgPlanId, billing: OrgBilling, couponCode?: string) => void;
  onCancelMembership?: () => void;
  onDowngradeToPro?: () => void;
  onBuyInviteCredits?: () => void;
}) {
  const [billing, setBilling] = useState<OrgBilling>("annual");
  const [confirmAction, setConfirmAction] = useState<"cancel" | "downgrade" | null>(null);
  const currentPlan: OrgPlanId = membership === "Premium" ? "premium" : membership === "Pro" ? "pro" : "free";
  const pricing = useOrganizerPlanPricing();
  const ORG_PLANS = useMemo(() => buildOrgPlans(pricing), [pricing]);
  const featureComparison = useOrgFeatureComparison();
  const display = usePlanCurrency();
  const { currency, rate } = display;
  const planCards = useOrgPlanCards();
  const inviteCredits = useInviteCreditQuota();

  const currentIndex = PLAN_ORDER.indexOf(currentPlan);
  // Every plan is always shown (Standard included) so organizers can compare the full ladder.
  const visiblePlans = PLAN_ORDER;
  const isTopPlan = currentPlan === "premium";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Upgrade Organizer Plan</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Gain advanced configuration tools, directory placement boosts, and lower submission/ticket commissions.</p>
      </div>

      {/* Current Plan Status */}
      <div className={`flex items-center gap-3 px-4 py-3.5 rounded-xl border ${isTopPlan ? "bg-amber-400/5 border-amber-400/25" : "bg-slate-50 dark:bg-slate-800 border-slate-100 dark:border-slate-700"}`}>
        <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${isTopPlan ? "bg-amber-400/15 text-amber-500" : currentPlan === "pro" ? "bg-primary/10 text-accent" : "bg-slate-200 dark:bg-slate-700 text-slate-500"}`}>
          <PlanIcon id={currentPlan} className="w-4.5 h-4.5" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-slate-500">Current Plan</p>
          {currentPlan === "pro" || currentPlan === "premium" ? (
            <MembershipBadge membership={currentPlan === "pro" ? "Pro" : "Premium"} size="sm" />
          ) : (
            <p className="text-sm font-bold text-slate-800 dark:text-white">{ORG_PLANS[currentPlan].name} Plan</p>
          )}
        </div>
        {daysRemaining !== null && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-primary/10 text-accent dark:text-blue-400 shrink-0">
            <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {daysRemaining} {daysRemaining === 1 ? "day" : "days"} remaining
          </span>
        )}
        {isTopPlan && (
          <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-amber-400/15 text-amber-600 dark:text-amber-400 uppercase tracking-wide shrink-0">
            Top Tier
          </span>
        )}
      </div>

      {/* Submitter Invite Credits — purchasable addon, works no matter which
          plan (or no plan) the organizer is on. */}
      <div className="flex items-center gap-4 px-5 py-4 rounded-2xl border border-dashed border-primary/30 bg-primary/5 flex-wrap">
        <div className="w-10 h-10 rounded-xl bg-primary/10 text-accent flex items-center justify-center shrink-0">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-black text-slate-800 dark:text-white">Submitter Invite Credits</p>
          {inviteCredits ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              <span className="font-bold text-slate-700 dark:text-slate-200">{inviteCredits.totalRemaining} remaining</span>
              {" "}({inviteCredits.membershipRemaining} from your plan + {inviteCredits.purchasedRemaining} purchased) — 1 credit invites 1 project.
            </p>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Buy a credit pack to invite more projects (1 credit/project) — works on top of your plan&apos;s built-in invites, or on its own on Standard.
            </p>
          )}
        </div>
        <button
          onClick={onBuyInviteCredits}
          className="w-full sm:w-auto shrink-0 px-4 py-2.5 rounded-lg text-xs font-black text-white bg-primary hover:bg-primary/90 transition-all"
        >
          Buy Credits
        </button>
      </div>

      {/* Top-tier congratulations banner */}
      {isTopPlan && (
        <div className="rounded-2xl border-2 border-amber-400/30 bg-gradient-to-br from-amber-400/10 to-transparent p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-amber-400/15 text-amber-500 flex items-center justify-center shrink-0">
            <PlanIcon id="premium" className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-black text-slate-800 dark:text-white">You&apos;re on our top plan!</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">You already have access to every organizer benefit BoxOfficeZone offers, including the lowest commissions and a dedicated account manager.</p>
          </div>
        </div>
      )}

      <PlanDisplayControls display={display} billing={billing} setBilling={setBilling} />

      {/* Plan Cards */}
      <div className={`grid grid-cols-1 gap-6 ${visiblePlans.length === 3 ? "lg:grid-cols-3" : visiblePlans.length === 2 ? "md:grid-cols-2 max-w-3xl mx-auto" : "max-w-md mx-auto"}`}>
        {visiblePlans.map(id => (
          <PlanCard
            key={id}
            plan={ORG_PLANS[id]}
            features={planCards[id]}
            billing={billing}
            isCurrent={id === currentPlan}
            isUpgrade={PLAN_ORDER.indexOf(id) > currentIndex}
            isDowngrade={PLAN_ORDER.indexOf(id) < currentIndex}
            daysRemaining={id === currentPlan ? daysRemaining : null}
            cancellationStatus={id === currentPlan ? cancellationStatus : null}
            currency={currency}
            rate={rate}
            onSelect={() => onSelectPlan(id, billing)}
            onDowngrade={() => setConfirmAction("downgrade")}
            onCancel={() => setConfirmAction("cancel")}
          />
        ))}
      </div>


      {/* Cancel / Downgrade confirmation */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setConfirmAction(null)} />
          <div className="relative bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              {confirmAction === "cancel" ? "Request Cancellation?" : "Downgrade to Pro?"}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-300 leading-relaxed">
              {confirmAction === "cancel"
                ? "Your plan stays exactly as it is while our team reviews this request — nothing changes yet. Once approved, any refund (or wallet credit, if this was paid via wallet) will be issued and your account moved to the Standard plan; if declined, everything simply continues as normal."
                : "You'll move to the Pro plan. If your Premium plan was paid for with wallet balance, any remaining committed months stay as an outstanding wallet balance — downgrading doesn't forgive what's owed, it only stops Premium. You'll need to clear it before renewing."}
            </p>
            <p className="text-[11px] text-slate-400">
              Cancelling mid-month still counts the current month as used.
            </p>
            {confirmAction === "cancel" && membershipBilling === "monthly" && (
              <p className="text-[11px] font-bold text-red-500">
                No refund for the current month — your plan stays active until the billing period ends.
              </p>
            )}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button onClick={() => setConfirmAction(null)} className="px-5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">
                Never mind
              </button>
              <button
                onClick={() => {
                  if (confirmAction === "cancel") onCancelMembership?.();
                  else onDowngradeToPro?.();
                  setConfirmAction(null);
                }}
                className="px-6 py-2.5 rounded-lg text-sm font-bold btn-red text-white shadow-md transition-all"
              >
                {confirmAction === "cancel" ? "Request Cancellation" : "Downgrade to Pro"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Perks Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          {
            icon: (
              <svg className="w-5 h-5 text-accent" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
              </svg>
            ),
            text: "Lower Submission & Ticket Fees",
          },
          {
            icon: (
              <svg className="w-5 h-5 text-accent" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            ),
            text: "Submission Fraud Protection",
          },
          {
            icon: (
              <svg className="w-5 h-5 text-accent" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
              </svg>
            ),
            text: "60% Marketing Service",
          },
          {
            icon: (
              <svg className="w-5 h-5 text-accent" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ),
            text: "Cancel Anytime, 1 Click",
          },
        ].map(p => (
          <div key={p.text} className="bg-slate-50 dark:bg-slate-800 rounded-xl p-3 text-center">
            <div className="flex justify-center mb-1.5">{p.icon}</div>
            <p className="text-[10px] font-bold text-slate-600 dark:text-slate-300">{p.text}</p>
          </div>
        ))}
      </div>

      {/* Full Feature Comparison */}
      <div>
        <h2 className="text-base font-black text-slate-900 dark:text-white mb-3">Full Feature Comparison</h2>
        <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-700">
          <table className="w-full text-left border-collapse min-w-[560px]">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800">
                <th className="py-2.5 px-4 text-[11px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">Feature</th>
                <th className="py-2.5 px-3 text-[11px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400 text-center">Standard</th>
                <th className="py-2.5 px-3 text-[11px] font-black uppercase tracking-wide text-accent text-center">Pro</th>
                <th className="py-2.5 px-3 text-[11px] font-black uppercase tracking-wide text-amber-500 text-center">Premium</th>
              </tr>
            </thead>
            <tbody>
              {featureComparison.map((row, i) => (
                <tr key={row.feature} className={i % 2 === 1 ? "bg-slate-50/60 dark:bg-slate-800/40" : ""}>
                  <td className="py-2 px-4 text-xs font-semibold text-slate-700 dark:text-slate-200">{row.feature}</td>
                  <td className="py-2 px-3 text-center"><ComparisonCell value={row.standard} /></td>
                  <td className="py-2 px-3 text-center"><ComparisonCell value={row.pro} /></td>
                  <td className="py-2 px-3 text-center"><ComparisonCell value={row.premium} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
