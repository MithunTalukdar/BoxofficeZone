"use client";

import { useEffect, useState } from "react";
import ExtraPayoutMethodFields, {
  EMPTY_EXTRA_PAYOUT_STATE,
  extraStateFromData,
  type ExtraPayoutFormState,
} from "@/components/payments/ExtraPayoutMethodFields";
import { PAYOUT_METHOD_OPTIONS, type PayoutMethodKey } from "@/lib/payout-methods";

export default function PaymentSetupPanel() {
  const [payoutMethod, setPayoutMethod] = useState<PayoutMethodKey>("paypal");
  const [paypalEmail, setPaypalEmail] = useState("");
  const [bankAccountHolder, setBankAccountHolder] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [bankIfscSwift, setBankIfscSwift] = useState("");
  const [bankName, setBankName] = useState("");
  const [upiId, setUpiId] = useState("");
  const [extras, setExtras] = useState<ExtraPayoutFormState>(EMPTY_EXTRA_PAYOUT_STATE);
  const [preference, setPreference] = useState<"auto" | "on_demand">("auto");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const loadSettings = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/creator/payout-settings")
      .then(async (r) => {
        const json = await r.json().catch(() => null);
        if (!r.ok) throw new Error(json?.error?.message ?? "Couldn't load your saved payout settings.");
        const d = json?.data;
        if (!d) return;
        if (d.method) setPayoutMethod(d.method as PayoutMethodKey);
        setPaypalEmail(d.paypalEmail ?? "");
        setBankAccountHolder(d.bankAccountHolder ?? "");
        setBankAccountNumber(d.bankAccountNumber ?? "");
        setBankIfscSwift(d.bankIfscSwift ?? "");
        setBankName(d.bankName ?? "");
        setUpiId(d.upiId ?? "");
        setExtras(extraStateFromData(d));
        setPreference(d.preference === "on_demand" ? "on_demand" : "auto");
      })
      .catch((err) => {
        setLoadError(err instanceof Error && err.message ? err.message : "Couldn't load your saved payout settings. Please retry before saving.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(loadSettings, 0);
    return () => clearTimeout(t);
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const res = await fetch("/api/v1/creator/payout-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preference,
          method: payoutMethod,
          paypalEmail: payoutMethod === "paypal" ? paypalEmail : undefined,
          bankAccountHolder: payoutMethod === "bank" ? bankAccountHolder : undefined,
          bankAccountNumber: payoutMethod === "bank" ? bankAccountNumber : undefined,
          bankIfscSwift: payoutMethod === "bank" ? bankIfscSwift : undefined,
          bankName: payoutMethod === "bank" ? bankName : undefined,
          upiId: payoutMethod === "upi" ? upiId : undefined,
          stripeAccountId: payoutMethod === "stripe" ? extras.stripeAccountId || undefined : undefined,
          stripeEmail: payoutMethod === "stripe" ? extras.stripeEmail || undefined : undefined,
          stripeCountry: payoutMethod === "stripe" ? extras.stripeCountry || undefined : undefined,
          cashfreeBeneficiaryId: payoutMethod === "cashfree" ? extras.cashfreeBeneficiaryId || undefined : undefined,
          cashfreeAccountHolder: payoutMethod === "cashfree" ? extras.cashfreeAccountHolder || undefined : undefined,
          cashfreeBankAccount: payoutMethod === "cashfree" ? extras.cashfreeBankAccount || undefined : undefined,
          cashfreeIfsc: payoutMethod === "cashfree" ? extras.cashfreeIfsc || undefined : undefined,
          cashfreeUpi: payoutMethod === "cashfree" ? extras.cashfreeUpi || undefined : undefined,
          cashfreeEmail: payoutMethod === "cashfree" ? extras.cashfreeEmail || undefined : undefined,
          cardAccountHolder: payoutMethod === "card" ? extras.cardAccountHolder || undefined : undefined,
          cardNetwork: payoutMethod === "card" ? (extras.cardNetwork || undefined) : undefined,
          cardLast4: payoutMethod === "card" ? extras.cardLast4 || undefined : undefined,
          cardIssuingBank: payoutMethod === "card" ? extras.cardIssuingBank || undefined : undefined,
          cardBillingEmail: payoutMethod === "card" ? extras.cardBillingEmail || undefined : undefined,
          cardTokenRef: payoutMethod === "card" ? extras.cardTokenRef || undefined : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Something went wrong. Please check your details and try again.");
        return;
      }
      setSaved(true);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Payment Setup</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Manage your payout methods (PayPal, Bank, UPI, Stripe, Cashfree &amp; Credit/Debit Card).</p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 space-y-6">
        {loadError && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50/70 dark:bg-red-950/30 px-4 py-3 text-xs text-red-700 dark:text-red-300">
            <span className="font-semibold">{loadError}</span>
            <button type="button" onClick={loadSettings} className="px-3 py-1 rounded-lg border border-red-200 dark:border-red-800 font-bold hover:bg-red-100/60 dark:hover:bg-red-900/30 shrink-0">Retry</button>
          </div>
        )}
        <h2 className="font-bold text-slate-800 dark:text-white">Payout Preferences</h2>

        <div>
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2 block">Payout Method</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {PAYOUT_METHOD_OPTIONS.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => { setPayoutMethod(m.key); setSaved(false); setError(""); }}
                disabled={loading}
                className={`py-3 px-3 rounded-xl text-sm font-bold border transition-all flex items-center justify-center gap-2 ${
                  payoutMethod === m.key
                    ? "bg-primary border-primary text-white shadow-sm"
                    : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/40"
                }`}
              >
                <span>{m.label}</span>
                {m.badge && (
                  <span className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-full font-extrabold ${payoutMethod === m.key ? "bg-white/20 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500"}`}>
                    {m.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {payoutMethod === "paypal" && (
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">PayPal Email</label>
            <input
              type="email"
              value={paypalEmail}
              onChange={(e) => { setPaypalEmail(e.target.value); setSaved(false); }}
              placeholder="paypal@email.com"
              className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
        )}

        {payoutMethod === "bank" && (
          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Account Holder Name</label>
              <input
                type="text"
                value={bankAccountHolder}
                onChange={(e) => { setBankAccountHolder(e.target.value); setSaved(false); }}
                placeholder="Full name as on bank account"
                className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Account Number</label>
              <input
                type="text"
                value={bankAccountNumber}
                onChange={(e) => { setBankAccountNumber(e.target.value); setSaved(false); }}
                placeholder="Enter account number"
                className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">IFSC / SWIFT Code</label>
                <input
                  type="text"
                  value={bankIfscSwift}
                  onChange={(e) => { setBankIfscSwift(e.target.value); setSaved(false); }}
                  placeholder="e.g. HDFC0001234"
                  className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Bank Name</label>
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => { setBankName(e.target.value); setSaved(false); }}
                  placeholder="e.g. HDFC Bank"
                  className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </div>
          </div>
        )}

        {payoutMethod === "upi" && (
          <div>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">UPI ID</label>
            <input
              type="text"
              value={upiId}
              onChange={(e) => { setUpiId(e.target.value); setSaved(false); }}
              placeholder="yourname@upi"
              className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
        )}

        <ExtraPayoutMethodFields
          method={payoutMethod}
          value={extras}
          onChange={(patch) => { setExtras((prev) => ({ ...prev, ...patch })); setSaved(false); }}
        />

        <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4">
          <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Withdrawal Policy</p>
          <p className="text-xs text-slate-500">No withdrawal fees within 1 week of earning. Standard processing time: 3–5 business days.</p>
        </div>

        {error && <p className="text-xs font-semibold text-red-500">{error}</p>}
        {saved && !error && <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">Payout preferences saved.</p>}

        <button
          onClick={handleSave}
          disabled={loading || saving || !!loadError}
          className="w-full py-3 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary/90 transition-all disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save Payout Preferences"}
        </button>
      </div>
    </div>
  );
}
