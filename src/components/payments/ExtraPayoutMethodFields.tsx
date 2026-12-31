"use client";

import type { PayoutMethodExtras, PayoutMethodKey } from "@/lib/payout-methods";

export type ExtraPayoutFormState = {
  stripeAccountId: string;
  stripeEmail: string;
  stripeCountry: string;
  cashfreeBeneficiaryId: string;
  cashfreeAccountHolder: string;
  cashfreeBankAccount: string;
  cashfreeIfsc: string;
  cashfreeUpi: string;
  cashfreeEmail: string;
  cardAccountHolder: string;
  cardNetwork: string;
  cardLast4: string;
  cardIssuingBank: string;
  cardBillingEmail: string;
  cardTokenRef: string;
};

export const EMPTY_EXTRA_PAYOUT_STATE: ExtraPayoutFormState = {
  stripeAccountId: "",
  stripeEmail: "",
  stripeCountry: "",
  cashfreeBeneficiaryId: "",
  cashfreeAccountHolder: "",
  cashfreeBankAccount: "",
  cashfreeIfsc: "",
  cashfreeUpi: "",
  cashfreeEmail: "",
  cardAccountHolder: "",
  cardNetwork: "Visa",
  cardLast4: "",
  cardIssuingBank: "",
  cardBillingEmail: "",
  cardTokenRef: "",
};

export function extraStateFromData(d: Partial<PayoutMethodExtras> | null | undefined): ExtraPayoutFormState {
  if (!d) return { ...EMPTY_EXTRA_PAYOUT_STATE };
  return {
    stripeAccountId: d.stripeAccountId ?? "",
    stripeEmail: d.stripeEmail ?? "",
    stripeCountry: d.stripeCountry ?? "",
    cashfreeBeneficiaryId: d.cashfreeBeneficiaryId ?? "",
    cashfreeAccountHolder: d.cashfreeAccountHolder ?? "",
    cashfreeBankAccount: d.cashfreeBankAccount ?? "",
    cashfreeIfsc: d.cashfreeIfsc ?? "",
    cashfreeUpi: d.cashfreeUpi ?? "",
    cashfreeEmail: d.cashfreeEmail ?? "",
    cardAccountHolder: d.cardAccountHolder ?? "",
    cardNetwork: d.cardNetwork ?? "Visa",
    cardLast4: d.cardLast4 ?? "",
    cardIssuingBank: d.cardIssuingBank ?? "",
    cardBillingEmail: d.cardBillingEmail ?? "",
    cardTokenRef: d.cardTokenRef ?? "",
  };
}

const inputCls =
  "mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30";
const labelCls = "text-xs font-semibold text-slate-500 uppercase tracking-wide";

export default function ExtraPayoutMethodFields({
  method,
  value,
  onChange,
}: {
  method: PayoutMethodKey;
  value: ExtraPayoutFormState;
  onChange: (patch: Partial<ExtraPayoutFormState>) => void;
}) {
  if (method === "stripe") {
    return (
      <div className="space-y-3 rounded-xl border border-[#635BFF]/20 bg-[#635BFF]/5 p-4">
        <p className="text-xs font-bold text-[#635BFF] dark:text-indigo-300">Stripe Connect Payout Details</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Stripe Account ID</label>
            <input
              type="text"
              value={value.stripeAccountId}
              onChange={(e) => onChange({ stripeAccountId: e.target.value })}
              placeholder="acct_1Example…"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Stripe Email</label>
            <input
              type="email"
              value={value.stripeEmail}
              onChange={(e) => onChange({ stripeEmail: e.target.value })}
              placeholder="payouts@yourdomain.com"
              className={inputCls}
            />
          </div>
        </div>
        <div>
          <label className={labelCls}>Country Code (optional)</label>
          <input
            type="text"
            maxLength={2}
            value={value.stripeCountry}
            onChange={(e) => onChange({ stripeCountry: e.target.value.toUpperCase() })}
            placeholder="US / IN / GB"
            className={inputCls}
          />
        </div>
      </div>
    );
  }

  if (method === "cashfree") {
    return (
      <div className="space-y-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
        <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">Cashfree Payout Beneficiary Details</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Beneficiary ID (optional)</label>
            <input
              type="text"
              value={value.cashfreeBeneficiaryId}
              onChange={(e) => onChange({ cashfreeBeneficiaryId: e.target.value })}
              placeholder="CF_BENE_001"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>UPI ID (optional)</label>
            <input
              type="text"
              value={value.cashfreeUpi}
              onChange={(e) => onChange({ cashfreeUpi: e.target.value })}
              placeholder="name@upi"
              className={inputCls}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Account Holder Name</label>
            <input
              type="text"
              value={value.cashfreeAccountHolder}
              onChange={(e) => onChange({ cashfreeAccountHolder: e.target.value })}
              placeholder="Full name as on bank account"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Bank Account Number</label>
            <input
              type="text"
              value={value.cashfreeBankAccount}
              onChange={(e) => onChange({ cashfreeBankAccount: e.target.value })}
              placeholder="Account number"
              className={inputCls}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>IFSC Code</label>
            <input
              type="text"
              value={value.cashfreeIfsc}
              onChange={(e) => onChange({ cashfreeIfsc: e.target.value.toUpperCase() })}
              placeholder="HDFC0001234"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Email</label>
            <input
              type="email"
              value={value.cashfreeEmail}
              onChange={(e) => onChange({ cashfreeEmail: e.target.value })}
              placeholder="beneficiary@email.com"
              className={inputCls}
            />
          </div>
        </div>
      </div>
    );
  }

  if (method === "card") {
    return (
      <div className="space-y-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/60 p-4">
        <div>
          <p className="text-xs font-bold text-slate-800 dark:text-white">Credit / Debit Card Payout Destination</p>
          <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5">
            Security notice: Never enter a full card number or CVV. Only the last 4 digits and non-sensitive card metadata are saved.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Cardholder Name</label>
            <input
              type="text"
              value={value.cardAccountHolder}
              onChange={(e) => onChange({ cardAccountHolder: e.target.value })}
              placeholder="Name printed on card"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Card Network</label>
            <select
              value={value.cardNetwork}
              onChange={(e) => onChange({ cardNetwork: e.target.value })}
              className={inputCls}
            >
              {["Visa", "Mastercard", "RuPay", "Amex", "Discover", "Other"].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Last 4 Digits Only</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={value.cardLast4}
              onChange={(e) => onChange({ cardLast4: e.target.value.replace(/\D/g, "").slice(0, 4) })}
              placeholder="4242"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Issuing Bank (optional)</label>
            <input
              type="text"
              value={value.cardIssuingBank}
              onChange={(e) => onChange({ cardIssuingBank: e.target.value })}
              placeholder="e.g. HDFC / Chase"
              className={inputCls}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Billing Email (optional)</label>
            <input
              type="email"
              value={value.cardBillingEmail}
              onChange={(e) => onChange({ cardBillingEmail: e.target.value })}
              placeholder="cards@domain.com"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Processor Token Ref (optional)</label>
            <input
              type="text"
              value={value.cardTokenRef}
              onChange={(e) => onChange({ cardTokenRef: e.target.value })}
              placeholder="card_tok_… (no card number)"
              className={inputCls}
            />
          </div>
        </div>
      </div>
    );
  }

  return null;
}
