"use client";

const CROWN = (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 7l4.5 4L12 5l4.5 6L21 7l-1.8 11H4.8L3 7z" />
  </svg>
);

type MinPlan = "pro" | "premium";

const PLAN_LABEL: Record<MinPlan, string> = { pro: "Pro", premium: "Premium" };

function Body({ feature, blurb, minPlan, onUpgrade, onClose }: { feature: string; blurb: string; minPlan: MinPlan; onUpgrade: () => void; onClose?: () => void }) {
  const planLabel = PLAN_LABEL[minPlan];
  return (
    <div className="text-center px-6 py-7 space-y-4">
      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-amber-500/25">
        {CROWN}
      </div>
      <div className="space-y-1.5">
        <p className="text-[11px] font-black uppercase tracking-widest text-amber-500">{planLabel} Feature</p>
        <h2 className="text-lg font-black text-slate-900 dark:text-white">{feature} is a {planLabel} feature</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">{blurb}</p>
      </div>
      <div className="flex items-center justify-center gap-3 pt-1">
        {onClose && (
          <button onClick={onClose} className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">
            Maybe later
          </button>
        )}
        <button onClick={onUpgrade} className="px-5 py-2.5 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 text-white text-sm font-black hover:from-amber-500 hover:to-amber-700 transition-all shadow-md shadow-amber-500/20">
          Upgrade to {planLabel}
        </button>
      </div>
    </div>
  );
}

const BLURB: Record<string, string> = {
  Webhooks: "Push real-time submission, ticket, and payout events to your own endpoints. Available on the Premium plan.",
  Integrations: "Connect BoxOfficeZone to your analytics and marketing tools. Available on the Premium plan.",
  "Audience Voting": "Let ticket holders vote for their favorite submissions during your festival. Available on the Pro plan and above.",
};
const blurbFor = (f: string, minPlan: MinPlan) => BLURB[f] ?? `${f} is available on the ${PLAN_LABEL[minPlan]} plan${minPlan === "pro" ? " and above" : ""}.`;

export function OrgPremiumUpsellModal({ feature, minPlan = "premium", onClose, onUpgrade }: { feature: string; minPlan?: MinPlan; onClose: () => void; onUpgrade: () => void }) {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <button onClick={onClose} className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
        <Body feature={feature} blurb={blurbFor(feature, minPlan)} minPlan={minPlan} onUpgrade={onUpgrade} onClose={onClose} />
      </div>
    </div>
  );
}

/** Full-panel locked state — shown when an organizer below `minPlan` lands on
 * a gated section directly (e.g. a bookmarked ?section= URL). */
export function OrgPremiumLockedPanel({ feature, minPlan = "premium", onUpgrade }: { feature: string; minPlan?: MinPlan; onUpgrade: () => void }) {
  const planLabel = PLAN_LABEL[minPlan];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">{feature}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Available on the {planLabel} plan{minPlan === "pro" ? " and above" : ""}.</p>
      </div>
      <div className="rounded-2xl border border-amber-200 dark:border-amber-500/20 bg-amber-50/50 dark:bg-amber-500/5 max-w-lg">
        <Body feature={feature} blurb={blurbFor(feature, minPlan)} minPlan={minPlan} onUpgrade={onUpgrade} />
      </div>
    </div>
  );
}
