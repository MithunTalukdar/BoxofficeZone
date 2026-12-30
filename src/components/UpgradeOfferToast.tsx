"use client";

import { useEffect, useState } from "react";
import { dismissUpgradeOffer, isUpgradeOfferDismissed, type UpgradeOfferRole } from "@/lib/upgrade-offer";

type Membership = "Pro" | "Premium" | undefined;
type TargetPlan = "pro" | "premium";

// Standard (no paid plan) is offered Pro; Pro is offered Premium; Premium has
// nothing left to upgrade to.
function nextPlan(membership: Membership): TargetPlan | null {
  if (membership === "Premium") return null;
  return membership === "Pro" ? "premium" : "pro";
}

const PLAN_LABEL: Record<TargetPlan, string> = { pro: "Pro", premium: "Premium" };

/**
 * The "Limited Offer" upgrade toast shown bottom-right on every dashboard
 * panel. The code/percentage is whatever admin-created membership coupon (see
 * the Membership Coupons admin panel) is currently redeemable by this account
 * — the toast simply doesn't show when none is available. Once closed it stays
 * hidden until the next sign-in (see src/lib/upgrade-offer.ts).
 */
export default function UpgradeOfferToast({
  role,
  userId,
  membership,
  enabled,
  onRedeem,
}: {
  role: UpgradeOfferRole;
  userId: string;
  membership: Membership;
  /** False while membership is still loading, for team-member sessions, or on panels where the toast would be redundant. */
  enabled: boolean;
  onRedeem: (planId: TargetPlan, couponCode: string) => void;
}) {
  const target = nextPlan(membership);
  const [offer, setOffer] = useState<{ code: string; discountPercent: number } | null>(null);
  // Safe to read during render: the toast renders nothing until the coupon
  // fetch resolves, so server and client markup match either way.
  const [dismissed, setDismissed] = useState(() => isUpgradeOfferDismissed(role, userId));

  useEffect(() => {
    if (!target || dismissed) return;
    let cancelled = false;
    fetch(`/api/v1/${role}/membership/available-coupon`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        // Room for one promo — the best (highest-discount) of possibly
        // several this account qualifies for. All of them are still listed
        // at checkout.
        const best = Array.isArray(json?.data) ? json.data[0] : null;
        if (!cancelled) setOffer(best?.code ? best : null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [role, target, dismissed]);

  const dismiss = () => {
    setDismissed(true);
    dismissUpgradeOffer(role, userId);
  };

  if (!enabled || !target || !offer || dismissed) return null;

  return (
    <div className="hub-toast fixed bottom-24 right-5 z-50 w-[calc(100%-2.5rem)] max-w-[260px]">
      <div className="relative bg-white dark:bg-slate-950 border border-amber-400/30 rounded-xl shadow-2xl overflow-hidden">
        <button
          onClick={dismiss}
          aria-label="Close offer"
          className="absolute top-2 right-2 p-1 rounded-md text-white/80 hover:text-white hover:bg-white/15 transition-all z-10"
        >
          <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
        </button>

        <div className="bg-gradient-to-br from-amber-500 to-orange-500 px-3.5 py-3 pr-8">
          <span className="text-[9px] font-black text-white/90 uppercase tracking-widest">Limited Offer</span>
          <p className="text-base font-black text-white leading-tight">Upgrade to {PLAN_LABEL[target]}</p>
          <p className="text-[11px] font-bold text-white/90 mt-0.5">{offer.discountPercent}% off — use coupon code</p>
        </div>
        <div className="p-3 space-y-2.5">
          <div className="flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-md border border-dashed border-amber-400/50 bg-amber-400/5">
            <span className="text-[11px] font-mono font-black tracking-widest text-slate-800 dark:text-white">{offer.code}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={dismiss}
              className="flex-1 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
            >
              Later
            </button>
            <button
              onClick={() => {
                dismiss();
                onRedeem(target, offer.code);
              }}
              className="flex-1 py-1.5 rounded-md text-[11px] font-black text-white bg-gradient-to-r from-amber-500 to-orange-500 hover:opacity-90 transition-all"
            >
              Redeem
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
