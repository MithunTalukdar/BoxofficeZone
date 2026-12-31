"use client";

import { useEffect, useState } from "react";
import { InlineLoadingBar } from "@/components/dashboard/WorkspaceAccessLoader";
import { type Txn, computeOrganizerBalance, MIN_PAYOUT_THRESHOLD } from "./orgTransactionsShared";
import OrgOnDemandPayoutModal from "./OrgOnDemandPayoutModal";
import type { OrgNavSection } from "./types";
import ExtraPayoutMethodFields, {
  EMPTY_EXTRA_PAYOUT_STATE,
  extraStateFromData,
  type ExtraPayoutFormState,
} from "@/components/payments/ExtraPayoutMethodFields";
import {
  PAYOUT_METHOD_OPTIONS,
  formatMaskedPayoutDestination,
  formatPayoutMethodLabel,
  type PayoutMethodExtras,
  type PayoutMethodKey,
} from "@/lib/payout-methods";

type FeeTable = { standard: number; pro: number; premium: number };
type PricingInfo = {
  tier: "free" | "pro" | "premium";
  hasOverride: boolean;
  ticketFee: FeeTable;
  submissionFee: FeeTable;
  effectiveTicketFeePct: number;
  effectiveSubmissionFeePct: number;
  onDemandPayout: { enabled: boolean; feePct: number };
};

type PayoutMethod = PayoutMethodKey;
type PayoutPreference = "monthly" | "festival_end";

type PayoutSettings = {
  preference: PayoutPreference;
  method: PayoutMethod | null;
  paypalEmail: string | null;
  bankAccountHolder: string | null;
  bankAccountNumber: string | null;
  bankIfscSwift: string | null;
  bankName: string | null;
  upiId: string | null;
} & PayoutMethodExtras;

const PLAN_ORDER: PricingInfo["tier"][] = ["free", "pro", "premium"];

function PlanIcon({ tier }: { tier: PricingInfo["tier"] }) {
  if (tier === "premium") {
    return (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 8l3 3 4-6 4 6 3-3v9a1 1 0 01-1 1H6a1 1 0 01-1-1V8z" />
      </svg>
    );
  }
  if (tier === "pro") {
    return (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M13 2L3 14h7l-1 8 10-12h-7l1-8z" />
      </svg>
    );
  }
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

export default function OrgAccountsSetupPanel({ onNavigate }: { onNavigate: (section: OrgNavSection) => void }) {
  const [activeTab, setActiveTab] = useState<"payout" | "commission">("payout");
  const [pricing, setPricing] = useState<PricingInfo | null>(null);

  const [payoutSettings, setPayoutSettings] = useState<PayoutSettings | null>(null);
  const [loadingSettings, setLoadingSettings] = useState(true);

  // Editable form state — mirrors payoutSettings, only persisted on Save.
  const [formPreference, setFormPreference] = useState<PayoutPreference>("monthly");
  const [formMethod, setFormMethod] = useState<PayoutMethod>("bank");
  const [formPaypalEmail, setFormPaypalEmail] = useState("");
  const [formBankAccountHolder, setFormBankAccountHolder] = useState("");
  const [formBankAccountNumber, setFormBankAccountNumber] = useState("");
  const [formBankIfscSwift, setFormBankIfscSwift] = useState("");
  const [formBankName, setFormBankName] = useState("");
  const [formUpiId, setFormUpiId] = useState("");
  const [formExtras, setFormExtras] = useState<ExtraPayoutFormState>(EMPTY_EXTRA_PAYOUT_STATE);

  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [settingsLoadError, setSettingsLoadError] = useState("");

  const [showOnDemandModal, setShowOnDemandModal] = useState(false);

  // Balance for the on-demand payout card/modal — same real ledger + calc
  // the Payouts tab uses (computeOrganizerBalance), so the number matches
  // exactly what "Total Available Balance" shows there. Fetched locally
  // (not via useOrganizerTransactions) so a successful on-demand request can
  // trigger a refetch and update the shown balance immediately.
  const [transactions, setTransactions] = useState<Txn[]>([]);
  const [membershipDebt, setMembershipDebt] = useState(0);
  const { availableBalance } = computeOrganizerBalance(transactions, membershipDebt);

  const loadTransactions = () => {
    fetch("/api/v1/organizer/transactions")
      .then(async (r) => {
        const json = await r.json().catch(() => null);
        if (!r.ok) throw new Error(json?.error?.message ?? "Couldn't load available balance.");
        setTransactions(json?.data ?? []);
      })
      .catch((err) => {
        setSaveError(err instanceof Error && err.message ? err.message : "Couldn't load available balance.");
      });
  };

  const loadPayoutSettings = () => {
    setLoadingSettings(true);
    setSettingsLoadError("");
    fetch("/api/v1/organizer/payout-settings")
      .then(async (r) => {
        const j = await r.json().catch(() => null);
        if (!r.ok) throw new Error(j?.error?.message ?? "Couldn't load your saved payout settings.");
        if (j?.data) {
          const s: PayoutSettings = j.data;
          setPayoutSettings(s);
          setFormPreference(s.preference);
          setFormMethod(s.method ?? "bank");
          setFormPaypalEmail(s.paypalEmail ?? "");
          setFormBankAccountHolder(s.bankAccountHolder ?? "");
          setFormBankAccountNumber(s.bankAccountNumber ?? "");
          setFormBankIfscSwift(s.bankIfscSwift ?? "");
          setFormBankName(s.bankName ?? "");
          setFormUpiId(s.upiId ?? "");
          setFormExtras(extraStateFromData(s));
        }
      })
      .catch((err) => {
        setSettingsLoadError(err instanceof Error && err.message ? err.message : "Couldn't load your saved payout settings. Please retry before saving.");
      })
      .finally(() => setLoadingSettings(false));
  };

  useEffect(() => {
    const t = setTimeout(() => {
      loadPayoutSettings();
      loadTransactions();
    }, 0);
    fetch("/api/v1/organizer/pricing")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => j?.data && setPricing(j.data))
      .catch(() => {});
    fetch("/api/v1/organizer/membership")
      .then(async (r) => {
        const json = await r.json().catch(() => null);
        if (!r.ok) return;
        setMembershipDebt(json?.data?.walletDebt ?? 0);
      })
      .catch(() => {});
    return () => clearTimeout(t);
  }, []);

  const handleSavePayout = async () => {
    setSaving(true);
    setSaveError("");
    try {
      const res = await fetch("/api/v1/organizer/payout-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preference: formPreference,
          method: formMethod,
          paypalEmail: formPaypalEmail || undefined,
          bankAccountHolder: formBankAccountHolder || undefined,
          bankAccountNumber: formBankAccountNumber || undefined,
          bankIfscSwift: formBankIfscSwift || undefined,
          bankName: formBankName || undefined,
          upiId: formUpiId || undefined,
          stripeAccountId: formMethod === "stripe" ? formExtras.stripeAccountId || undefined : undefined,
          stripeEmail: formMethod === "stripe" ? formExtras.stripeEmail || undefined : undefined,
          stripeCountry: formMethod === "stripe" ? formExtras.stripeCountry || undefined : undefined,
          cashfreeBeneficiaryId: formMethod === "cashfree" ? formExtras.cashfreeBeneficiaryId || undefined : undefined,
          cashfreeAccountHolder: formMethod === "cashfree" ? formExtras.cashfreeAccountHolder || undefined : undefined,
          cashfreeBankAccount: formMethod === "cashfree" ? formExtras.cashfreeBankAccount || undefined : undefined,
          cashfreeIfsc: formMethod === "cashfree" ? formExtras.cashfreeIfsc || undefined : undefined,
          cashfreeUpi: formMethod === "cashfree" ? formExtras.cashfreeUpi || undefined : undefined,
          cashfreeEmail: formMethod === "cashfree" ? formExtras.cashfreeEmail || undefined : undefined,
          cardAccountHolder: formMethod === "card" ? formExtras.cardAccountHolder || undefined : undefined,
          cardNetwork: formMethod === "card" ? (formExtras.cardNetwork || undefined) : undefined,
          cardLast4: formMethod === "card" ? formExtras.cardLast4 || undefined : undefined,
          cardIssuingBank: formMethod === "card" ? formExtras.cardIssuingBank || undefined : undefined,
          cardBillingEmail: formMethod === "card" ? formExtras.cardBillingEmail || undefined : undefined,
          cardTokenRef: formMethod === "card" ? formExtras.cardTokenRef || undefined : undefined,
        }),
      });
      if (res.ok) {
        loadPayoutSettings();
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 2000);
      } else {
        const json = await res.json().catch(() => null);
        setSaveError(json?.error?.message ?? "Something went wrong.");
      }
    } catch {
      setSaveError("Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const maskedDestination = (s: PayoutSettings) => formatMaskedPayoutDestination(s);

  return (
    <div className="space-y-6">
      {showOnDemandModal && pricing && (
        <OrgOnDemandPayoutModal
          onClose={() => setShowOnDemandModal(false)}
          availableBalance={availableBalance}
          feePct={pricing.onDemandPayout.enabled ? pricing.onDemandPayout.feePct : 0}
          onSubmitted={loadTransactions}
        />
      )}

      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Setup</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Manage payment configurations, commission structure, and payout preferences.</p>
      </div>

      {/* Tabs */}
      <div className="overflow-x-auto -mx-1 px-1">
        <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1 w-full">
          {([
            { key: "payout", label: "Payout Preferences" },
            { key: "commission", label: "Pricing Settings" },
          ] as const).map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-1 px-4 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${activeTab === tab.key ? "bg-white dark:bg-slate-900 text-accent shadow-sm" : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "payout" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 space-y-6">
            <h2 className="font-bold text-slate-800 dark:text-white">Payout Preferences</h2>

            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2 block">Payout Preference</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {([
                  { key: "monthly", label: "Monthly", desc: "One consolidated payout within 7 days of each month" },
                  { key: "festival_end", label: "Festival End", desc: "One payout after this festival's submission window closes" },
                ] as const).map(opt => (
                  <button
                    key={opt.key}
                    onClick={() => setFormPreference(opt.key)}
                    className={`text-left py-3 px-4 rounded-xl border transition-all ${formPreference === opt.key ? "bg-primary/5 border-primary text-accent" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/40"}`}
                  >
                    <p className="text-sm font-bold">{opt.label}</p>
                    <p className="text-xs mt-0.5 opacity-80">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* On-Demand Payout — a separate action, not a standing preference */}
            {pricing && (
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <p className="text-sm font-bold text-slate-800 dark:text-white">Need cash now?</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {!payoutSettings?.method ? (
                      <>Set up your payout method below before requesting a payout.</>
                    ) : (
                      <>
                        {pricing.onDemandPayout.enabled
                          ? <>Request an on-demand payout — a {pricing.onDemandPayout.feePct}% fee applies.</>
                          : <>Request an on-demand payout — currently free, no fee applies.</>}{" "}
                        Available: <span className="font-bold text-slate-700 dark:text-slate-300">${availableBalance.toFixed(2)}</span>
                      </>
                    )}
                  </p>
                </div>
                <button
                  onClick={() => setShowOnDemandModal(true)}
                  disabled={availableBalance <= 0 || !payoutSettings?.method}
                  className="shrink-0 px-4 py-2 rounded-lg bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Request On-Demand Payout
                </button>
              </div>
            )}

            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2 block">Payout Method</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {PAYOUT_METHOD_OPTIONS.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => { setFormMethod(m.key); setSaveError(""); }}
                    className={`py-3 px-3 rounded-xl text-sm font-bold border transition-all flex items-center justify-center gap-2 ${
                      formMethod === m.key
                        ? "bg-primary border-primary text-white shadow-sm"
                        : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/40"
                    }`}
                  >
                    <span>{m.label}</span>
                    {m.badge && (
                      <span className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-full font-extrabold ${formMethod === m.key ? "bg-white/20 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500"}`}>
                        {m.badge}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {formMethod === "paypal" && (
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">PayPal Payout Email</label>
                <input
                  type="email"
                  value={formPaypalEmail}
                  onChange={(e) => setFormPaypalEmail(e.target.value)}
                  placeholder="billing@yourfestival.org"
                  className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            )}

            {formMethod === "bank" && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Account Holder Name</label>
                    <input type="text" value={formBankAccountHolder} onChange={(e) => setFormBankAccountHolder(e.target.value)} placeholder="Full name / organization as on bank account" className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Account Number</label>
                    <input type="text" value={formBankAccountNumber} onChange={(e) => setFormBankAccountNumber(e.target.value)} placeholder="Enter account number" className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">IFSC / SWIFT Code</label>
                    <input type="text" value={formBankIfscSwift} onChange={(e) => setFormBankIfscSwift(e.target.value)} placeholder="e.g. HDFC0001234" className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Bank Name</label>
                    <input type="text" value={formBankName} onChange={(e) => setFormBankName(e.target.value)} placeholder="e.g. HDFC Bank" className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
                  </div>
                </div>
              </div>
            )}

            {formMethod === "upi" && (
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">UPI ID</label>
                <input type="text" value={formUpiId} onChange={(e) => setFormUpiId(e.target.value)} placeholder="yourfestival@upi" className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
              </div>
            )}

            <ExtraPayoutMethodFields
              method={formMethod}
              value={formExtras}
              onChange={(patch) => setFormExtras((prev) => ({ ...prev, ...patch }))}
            />

            <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4">
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Payout Policy</p>
              <p className="text-xs text-slate-500">
                All payouts are processed within 7 business days of the end of each month. Payouts require a minimum balance of ${MIN_PAYOUT_THRESHOLD}.
              </p>
            </div>

            {settingsLoadError && (
              <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50/70 dark:bg-red-950/30 px-4 py-3 text-xs text-red-700 dark:text-red-300">
                <span className="font-semibold">{settingsLoadError}</span>
                <button type="button" onClick={loadPayoutSettings} className="px-3 py-1 rounded-lg border border-red-200 dark:border-red-800 font-bold hover:bg-red-100/60 dark:hover:bg-red-900/30 shrink-0">Retry</button>
              </div>
            )}
            {saveError && <p role="alert" className="text-xs text-red-500">{saveError}</p>}

            <button onClick={handleSavePayout} disabled={saving || loadingSettings || !!settingsLoadError} className="w-full py-3 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary/90 transition-all disabled:opacity-60">
              {saving ? "Saving…" : saveSuccess ? "Preferences Saved!" : "Save Payout Preferences"}
            </button>
          </div>

          <div className="space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4">
              <p className="text-xs font-black text-slate-400 uppercase tracking-wide mb-3">Current Payout Setup</p>
              {settingsLoadError ? (
                <p className="text-xs text-red-600 dark:text-red-400">Couldn&apos;t load payout setup.</p>
              ) : loadingSettings || !payoutSettings ? (
                <InlineLoadingBar label="Loading payout setup…" />
              ) : (
                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Method</span>
                    <span className="font-bold text-slate-800 dark:text-white">
                      {formatPayoutMethodLabel(payoutSettings.method)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Destination</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300 text-right">{maskedDestination(payoutSettings)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Preference</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">{payoutSettings.preference === "monthly" ? "Monthly" : "Festival End"}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 text-xs text-slate-500 leading-relaxed">
              <span className="font-bold text-slate-700 dark:text-slate-300 block mb-0.5">Payout policy disclaimer</span>
              All payouts are processed within 7 business days of the end of each month. Payouts require a minimum balance of ${MIN_PAYOUT_THRESHOLD}.
            </div>
          </div>
        </div>
      )}

      {activeTab === "commission" && (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 space-y-6">
          <div>
            <h2 className="font-bold text-slate-800 dark:text-white">Pricing Settings</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              The BoxOfficeZone fee on paid ticket sales and paid submissions depends on your membership plan. There are no upfront or listing charges.
            </p>
          </div>

          {([
            {
              title: "Ticket Fee",
              unit: "per paid ticket",
              table: pricing?.ticketFee,
              fallback: { pro: 7, premium: 5 },
              standardNote: "Free ticketing only — paid tickets aren't available on this plan.",
              paidNote: "Charged on paid ticket sales.",
            },
            {
              title: "Submission Fee",
              unit: "per paid submission",
              table: pricing?.submissionFee,
              fallback: { pro: 12, premium: 10 },
              standardNote: "Free submissions only — you can't charge entry fees on this plan.",
              paidNote: "Taken from your share of each paid submission — never charged to the creator.",
            },
          ] as const).map((group) => (
            <div key={group.title} className="space-y-3">
              <p className="text-sm font-bold text-slate-800 dark:text-white">{group.title}</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {([
                  { key: "free", label: "Standard", pct: 0, note: group.standardNote },
                  { key: "pro", label: "Pro", pct: group.table?.pro ?? group.fallback.pro, note: group.paidNote },
                  { key: "premium", label: "Premium", pct: group.table?.premium ?? group.fallback.premium, note: group.paidNote },
                ] as const).map((row) => {
                  const current = pricing?.tier === row.key;
                  const canUpgrade = !!pricing && PLAN_ORDER.indexOf(row.key) > PLAN_ORDER.indexOf(pricing.tier);
                  return (
                    <div
                      key={row.key}
                      className={`relative text-left p-4 rounded-xl border-2 transition-all overflow-hidden ${current ? "border-primary bg-primary/5 shadow-md shadow-primary/10" : "border-slate-200 dark:border-slate-700"}`}
                    >
                      {current && <div className="absolute inset-x-0 top-0 h-1 bg-primary" />}
                      <div className="flex items-center justify-between mb-1.5">
                        <span className={`inline-flex items-center gap-1.5 text-sm font-bold ${current ? "text-accent" : "text-slate-800 dark:text-white"}`}>
                          <PlanIcon tier={row.key} />
                          {row.label}
                        </span>
                        {current && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wide px-2 py-0.5 rounded-full bg-primary text-white">
                            <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                            Your plan
                          </span>
                        )}
                      </div>
                      <p className="text-2xl font-black text-slate-900 dark:text-white">
                        {row.key === "free" ? "Free" : `${row.pct}%`}
                        {row.key !== "free" && <span className="text-xs font-bold text-slate-400 ml-1">{group.unit}</span>}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mt-1.5">{row.note}</p>
                      {canUpgrade && (
                        <button
                          onClick={() => onNavigate("upgrade")}
                          className="mt-3 w-full py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 transition-all"
                        >
                          Upgrade
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {pricing?.hasOverride && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Custom BoxOfficeZone rates have been set for your account — ticket{" "}
              <span className="font-bold">{pricing.effectiveTicketFeePct}%</span>, submission{" "}
              <span className="font-bold">{pricing.effectiveSubmissionFeePct}%</span>.
            </p>
          )}
          <p className="text-xs text-slate-400">
            Each paid ticket type has an &quot;Absorb the BoxOfficeZone fee&quot; toggle in Manage Tickets — keep it on to pay the fee yourself, or turn it off to pass it to the buyer at checkout. The submission fee is always paid by you.
          </p>
        </div>
      )}
    </div>
  );
}
