"use client";

import { useEffect, useState } from "react";
import { usePanelRequest } from "@/hooks/usePanelRequest";
import { SkeletonList } from "./Skeleton";

type PayoutType = "monthly" | "festival_end" | "on_demand";
type PayoutStatus = "Pending" | "Approved" | "Paid" | "Rejected";

type BankSnapshot = { accountHolder?: string; accountNumber?: string; ifscSwift?: string; bankName?: string };
type PaypalSnapshot = { paypalEmail?: string };
type UpiSnapshot = { upiId?: string };
type ExtraSnapshot = {
  stripeAccountId?: string; stripeEmail?: string; stripeCountry?: string;
  cashfreeBeneficiaryId?: string; cashfreeAccountHolder?: string; cashfreeBankAccount?: string; cashfreeIfsc?: string; cashfreeUpi?: string; cashfreeEmail?: string;
  cardAccountHolder?: string; cardNetwork?: string; cardLast4?: string; cardIssuingBank?: string; cardBillingEmail?: string; cardTokenRef?: string;
};
type DestinationSnapshot = BankSnapshot & PaypalSnapshot & UpiSnapshot & ExtraSnapshot;

type PayoutRow = {
  id: string;
  type: PayoutType;
  periodLabel: string;
  organizer: { id: string; name: string; email: string };
  festival: { id: string; name: string } | null;
  grossAmount: string | number;
  feeAmount: string | number;
  netAmount: string | number;
  method: "bank" | "paypal" | "upi" | "stripe" | "cashfree" | "card" | null;
  destinationSnapshot: DestinationSnapshot | null;
  status: PayoutStatus;
  referenceNote: string | null;
  approvedAt: string | null;
  paidAt: string | null;
  rejectedAt: string | null;
  rejectedReason: string | null;
  createdAt: string;
};

type EndedFestival = { id: string; name: string; submissionCloseDate: string; organizer: { id: string; name: string; email: string } };

const TABS: { key: PayoutType; label: string; blurb: string }[] = [
  { key: "monthly", label: "Monthly", blurb: "One consolidated payout per organizer, generated once a month." },
  { key: "festival_end", label: "Festival End", blurb: "A one-time payout after a festival's submission window closes." },
  { key: "on_demand", label: "On-Demand", blurb: "Organizer-requested withdrawals — just review and act on these." },
];

const STATUS_COLOR: Record<PayoutStatus, string> = {
  Pending: "bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400",
  Approved: "bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-400",
  Paid: "bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400",
  Rejected: "bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400",
};

const METHOD_LABEL: Record<string, string> = {
  bank: "Bank Transfer",
  paypal: "PayPal",
  upi: "UPI",
  stripe: "Stripe",
  cashfree: "Cashfree",
  card: "Credit / Debit Card",
};

function destinationLine(method: PayoutRow["method"], d: DestinationSnapshot | null): string {
  if (!method || !d) return "No payout method on file";
  if (method === "bank") {
    const last4 = d.accountNumber ? d.accountNumber.slice(-4) : "????";
    return `${d.bankName || "Bank"} •••• ${last4} — ${d.accountHolder || "—"}`;
  }
  if (method === "paypal") return d.paypalEmail || "—";
  if (method === "upi") return d.upiId || "—";
  if (method === "stripe") return d.stripeAccountId || d.stripeEmail || "—";
  if (method === "cashfree") {
    if (d.cashfreeBeneficiaryId) return d.cashfreeBeneficiaryId;
    if (d.cashfreeUpi) return d.cashfreeUpi;
    if (d.cashfreeBankAccount) return `•••• ${d.cashfreeBankAccount.slice(-4)}`;
    return d.cashfreeEmail || "—";
  }
  if (method === "card") return d.cardLast4 ? `${d.cardNetwork || "Card"} •••• ${d.cardLast4}` : "—";
  return "—";
}

function monthLabel(periodLabel: string): string {
  const [y, m] = periodLabel.split("-").map(Number);
  if (!y || !m) return periodLabel;
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const inputCls =
  "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";

function TextModal({
  title, label, placeholder, confirmLabel, onCancel, onConfirm,
}: {
  title: string; label: string; placeholder: string; confirmLabel: string;
  onCancel: () => void; onConfirm: (text: string) => Promise<string | null>;
}) {
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <h2 className="text-base font-black text-slate-900 dark:text-white">{title}</h2>
        <div>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">{label}</label>
          <textarea className={`${inputCls} min-h-20 resize-y`} value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} autoFocus />
        </div>
        {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-600 dark:text-slate-400">Cancel</button>
          <button
            onClick={async () => {
              if (!text.trim()) return;
              setSaving(true);
              setError("");
              const err = await onConfirm(text.trim());
              setSaving(false);
              if (err) setError(err);
            }}
            disabled={saving || !text.trim()}
            className="flex-1 py-2.5 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary/90 disabled:opacity-60"
          >
            {saving ? "Saving..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

// One payout row — collapsed shows everything an admin needs to act without
// clicking in; expanding just adds the payout-method destination details and
// a short timeline, since those are secondary to the approve/pay decision.
function PayoutRowCard({
  row, expanded, onToggleExpand, selected, onToggleSelect, onApprove, onReject, onPay, onOpenOrganizer,
}: {
  row: PayoutRow;
  expanded: boolean;
  onToggleExpand: () => void;
  selected: boolean;
  onToggleSelect: () => void;
  onApprove: () => void;
  onReject: () => void;
  onPay: () => void;
  onOpenOrganizer: () => void;
}) {
  const periodDisplay =
    row.type === "on_demand" ? "On-Demand Request" : row.type === "festival_end" ? (row.festival?.name ?? "Festival End") : monthLabel(row.periodLabel);

  return (
    <div className="border-b border-slate-100 dark:border-slate-800 last:border-0">
      <div className="flex items-center gap-3 px-4 py-3.5">
        <input type="checkbox" checked={selected} onChange={onToggleSelect} className="shrink-0" />
        <div onClick={onToggleExpand} className="flex-1 min-w-0 grid grid-cols-[1.4fr_1.2fr_0.9fr_1.3fr_0.8fr] gap-3 items-center text-left cursor-pointer">
          <div className="min-w-0">
            <button
              onClick={(e) => { e.stopPropagation(); onOpenOrganizer(); }}
              className="font-semibold text-slate-800 dark:text-white truncate hover:text-accent hover:underline text-left"
            >
              {row.organizer.name}
            </button>
            <p className="text-xs text-slate-400 truncate">{row.organizer.email}</p>
          </div>
          <p className="text-slate-600 dark:text-slate-400 truncate">{periodDisplay}</p>
          <p className="font-bold text-slate-800 dark:text-white">${Number(row.netAmount).toFixed(2)}</p>
          <p className="text-slate-600 dark:text-slate-400 truncate text-xs">{destinationLine(row.method, row.destinationSnapshot)}</p>
          <span className={`justify-self-start px-2.5 py-0.5 rounded-full text-xs font-bold ${STATUS_COLOR[row.status]}`}>{row.status}</span>
        </div>
        <div className="flex gap-1.5 shrink-0">
          {row.status === "Pending" && (
            <>
              <button onClick={onApprove} className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-white bg-primary">Approve</button>
              <button onClick={onReject} className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-red-500 border border-red-200">Reject</button>
            </>
          )}
          {row.status === "Approved" && (
            <>
              <button onClick={onPay} className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-white bg-emerald-600">Mark Paid</button>
              <button onClick={onReject} className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-red-500 border border-red-200">Reject</button>
            </>
          )}
          <button onClick={onToggleExpand} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
            <svg className={`w-3.5 h-3.5 transition-transform ${expanded ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
          </button>
        </div>
      </div>

      {expanded && (
        <div className="px-4 pb-4 -mt-1">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 p-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <p className="text-slate-400 mb-0.5">Revenue Claimed</p>
              <p className="font-bold text-slate-800 dark:text-white">${Number(row.grossAmount).toFixed(2)}</p>
            </div>
            <div>
              <p className="text-slate-400 mb-0.5">Fee Deducted</p>
              <p className="font-bold text-slate-800 dark:text-white">${Number(row.feeAmount).toFixed(2)}</p>
            </div>
            <div>
              <p className="text-slate-400 mb-0.5">Payout Method</p>
              <p className="font-bold text-slate-800 dark:text-white">{row.method ? METHOD_LABEL[row.method] : "—"}</p>
              <p className="text-slate-500 dark:text-slate-400">{destinationLine(row.method, row.destinationSnapshot)}</p>
              {row.method === "bank" && row.destinationSnapshot?.ifscSwift && (
                <p className="text-slate-500 dark:text-slate-400">IFSC/SWIFT: {row.destinationSnapshot.ifscSwift}</p>
              )}
            </div>
            <div>
              <p className="text-slate-400 mb-0.5">Reference</p>
              <p className="font-mono font-bold text-slate-800 dark:text-white">{row.referenceNote ?? "—"}</p>
            </div>
            <div>
              <p className="text-slate-400 mb-0.5">Created</p>
              <p className="font-semibold text-slate-700 dark:text-slate-300">{fmtDate(row.createdAt)}</p>
            </div>
            <div>
              <p className="text-slate-400 mb-0.5">Approved</p>
              <p className="font-semibold text-slate-700 dark:text-slate-300">{fmtDate(row.approvedAt)}</p>
            </div>
            <div>
              <p className="text-slate-400 mb-0.5">Paid</p>
              <p className="font-semibold text-slate-700 dark:text-slate-300">{fmtDate(row.paidAt)}</p>
            </div>
            {row.status === "Rejected" && (
              <div>
                <p className="text-slate-400 mb-0.5">Rejected</p>
                <p className="font-semibold text-red-500">{fmtDate(row.rejectedAt)} — {row.rejectedReason ?? "No reason given"}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

type OrganizerPayoutSettings = {
  preference: "monthly" | "festival_end" | string;
  method: "bank" | "paypal" | "upi" | "stripe" | "cashfree" | "card" | null;
  paypalEmail: string | null;
  bankAccountHolder: string | null;
  bankAccountNumber: string | null;
  bankIfscSwift: string | null;
  bankName: string | null;
  upiId: string | null;
} | null;

type OrganizerProfile = {
  organizer: { id: string; name: string; email: string };
  settings: OrganizerPayoutSettings;
  payouts: PayoutRow[];
  balance: { availableBalance: number; pendingBalance: number };
  totals: { pending: number; approved: number; paid: number };
};

const TYPE_LABEL: Record<PayoutType, string> = { monthly: "Monthly", festival_end: "Festival End", on_demand: "On-Demand" };

// Full organizer payout profile — opened by clicking an organizer's name
// anywhere in the list. Shows the real, unmasked saved payout method (the
// admin needs the actual account number to wire money, not a preview), a
// running total of what's pending/approved/already paid, and every payout
// this organizer has ever had across all three types in one place.
function OrganizerPayoutModal({ organizerId, onClose, onAfterAction }: { organizerId: string; onClose: () => void; onAfterAction: () => void }) {
  const [data, setData] = useState<OrganizerProfile | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [payModal, setPayModal] = useState<{ ids: string[] } | null>(null);
  const [rejectModal, setRejectModal] = useState<{ ids: string[] } | null>(null);

  const { loading, failed, reload: load } = usePanelRequest(organizerId, async signal => {
    const res = await fetch(`/api/v1/admin/payouts/organizer/${organizerId}`, { signal });
    const json = await res.json().catch(() => null);
    if (signal.aborted) return;
    if (!res.ok || !json?.data) {
      setLoadError(json?.error?.message ?? "Could not load organizer payout profile.");
      throw new Error("Organizer payout load failed");
    }
    setLoadError("");
    setData(json.data);
  }, () => setData(null));

  const act = async (action: "approve" | "pay" | "reject", ids: string[], extra?: { referenceNote?: string; reason?: string }): Promise<string | null> => {
    setActionError("");
    try {
      const res = await fetch("/api/v1/admin/payouts/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, action, ...extra }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = json?.error?.message ?? "Could not update payout status.";
        setActionError(msg);
        return msg;
      }
      const failedItems = Array.isArray(json?.data?.failed) ? json.data.failed : [];
      if (failedItems.length > 0) {
        const msg = failedItems[0]?.message ?? `${failedItems.length} payout update(s) failed.`;
        setActionError(msg);
        load();
        onAfterAction();
        return msg;
      }
      load();
      onAfterAction();
      return null;
    } catch {
      const msg = "Could not update payout status.";
      setActionError(msg);
      return msg;
    }
  };

  const settings = data?.settings;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-3xl max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">{data?.organizer.name ?? "Organizer"}</h2>
            <p className="text-xs text-slate-400">{data?.organizer.email}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {actionError && (
            <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
              {actionError}
            </div>
          )}
          {loading ? (
            <SkeletonList rows={4} />
          ) : failed || !data ? (
            <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
              <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Could not load organizer payout profile."}</p>
              <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
            </div>
          ) : (
            <>
              {/* Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-slate-100 dark:border-slate-800 p-3">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wide mb-1">Available Balance</p>
                  <p className="text-lg font-black text-slate-900 dark:text-white">${data.balance.availableBalance.toFixed(2)}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Not yet claimed by any payout</p>
                </div>
                <div className="rounded-xl border border-slate-100 dark:border-slate-800 p-3">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wide mb-1">Pending Approval</p>
                  <p className="text-lg font-black text-blue-600 dark:text-blue-400">${data.totals.pending.toFixed(2)}</p>
                </div>
                <div className="rounded-xl border border-slate-100 dark:border-slate-800 p-3">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wide mb-1">Approved — Awaiting Payment</p>
                  <p className="text-lg font-black text-amber-600 dark:text-amber-400">${data.totals.approved.toFixed(2)}</p>
                </div>
                <div className="rounded-xl border border-slate-100 dark:border-slate-800 p-3">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wide mb-1">Total Paid</p>
                  <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">${data.totals.paid.toFixed(2)}</p>
                </div>
              </div>

              {/* Payout method */}
              <div className="rounded-xl border border-slate-100 dark:border-slate-800 p-4">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wide mb-2">Payout Method</p>
                {!settings?.method ? (
                  <p className="text-sm text-slate-400">No payout method saved yet.</p>
                ) : settings.method === "bank" ? (
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div><p className="text-slate-400 mb-0.5">Account Holder</p><p className="font-bold text-slate-800 dark:text-white">{settings.bankAccountHolder || "—"}</p></div>
                    <div><p className="text-slate-400 mb-0.5">Account Number</p><p className="font-mono font-bold text-slate-800 dark:text-white">{settings.bankAccountNumber || "—"}</p></div>
                    <div><p className="text-slate-400 mb-0.5">Bank Name</p><p className="font-bold text-slate-800 dark:text-white">{settings.bankName || "—"}</p></div>
                    <div><p className="text-slate-400 mb-0.5">IFSC / SWIFT</p><p className="font-mono font-bold text-slate-800 dark:text-white">{settings.bankIfscSwift || "—"}</p></div>
                  </div>
                ) : settings.method === "paypal" ? (
                  <div className="text-xs"><p className="text-slate-400 mb-0.5">PayPal Email</p><p className="font-bold text-slate-800 dark:text-white">{settings.paypalEmail || "—"}</p></div>
                ) : settings.method === "stripe" ? (
                  <div className="text-xs"><p className="text-slate-400 mb-0.5">Stripe</p><p className="font-bold text-slate-800 dark:text-white">{(settings as ExtraSnapshot).stripeAccountId || (settings as ExtraSnapshot).stripeEmail || "—"}</p></div>
                ) : settings.method === "cashfree" ? (
                  <div className="text-xs"><p className="text-slate-400 mb-0.5">Cashfree</p><p className="font-bold text-slate-800 dark:text-white">{(settings as ExtraSnapshot).cashfreeBeneficiaryId || (settings as ExtraSnapshot).cashfreeUpi || (settings as ExtraSnapshot).cashfreeEmail || "—"}</p></div>
                ) : settings.method === "card" ? (
                  <div className="text-xs"><p className="text-slate-400 mb-0.5">Credit / Debit Card</p><p className="font-bold text-slate-800 dark:text-white">{(settings as ExtraSnapshot).cardLast4 ? `${(settings as ExtraSnapshot).cardNetwork || "Card"} •••• ${(settings as ExtraSnapshot).cardLast4}` : "—"}</p></div>
                ) : (
                  <div className="text-xs"><p className="text-slate-400 mb-0.5">UPI ID</p><p className="font-bold text-slate-800 dark:text-white">{settings.upiId || "—"}</p></div>
                )}
                <p className="text-[10px] text-slate-400 mt-3">
                  Settlement preference: <span className="font-bold">{settings?.preference === "festival_end" ? "Festival End" : "Monthly"}</span>
                </p>
              </div>

              {/* All payouts for this organizer */}
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wide mb-2">All Payouts</p>
                <div className="rounded-xl border border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                  {data.payouts.map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 dark:text-white">
                          {TYPE_LABEL[p.type]} — {p.type === "festival_end" ? (p.festival?.name ?? "Festival End") : p.type === "monthly" ? monthLabel(p.periodLabel) : "Request"}
                        </p>
                        <p className="text-slate-400">{fmtDate(p.createdAt)}{p.referenceNote ? ` · Ref: ${p.referenceNote}` : ""}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-bold text-slate-800 dark:text-white">${Number(p.netAmount).toFixed(2)}</span>
                        <span className={`px-2 py-0.5 rounded-full font-bold ${STATUS_COLOR[p.status]}`}>{p.status}</span>
                        {p.status === "Pending" && (
                          <>
                            <button onClick={() => act("approve", [p.id])} className="px-2 py-1 rounded-lg font-bold text-white bg-primary">Approve</button>
                            <button onClick={() => setRejectModal({ ids: [p.id] })} className="px-2 py-1 rounded-lg font-bold text-red-500 border border-red-200">Reject</button>
                          </>
                        )}
                        {p.status === "Approved" && (
                          <>
                            <button onClick={() => setPayModal({ ids: [p.id] })} className="px-2 py-1 rounded-lg font-bold text-white bg-emerald-600">Mark Paid</button>
                            <button onClick={() => setRejectModal({ ids: [p.id] })} className="px-2 py-1 rounded-lg font-bold text-red-500 border border-red-200">Reject</button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                  {!data.payouts.length && <p className="px-4 py-8 text-center text-slate-400">No payouts for this organizer yet.</p>}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {payModal && (
        <TextModal
          title="Mark as Paid"
          label="Reference (bank UTR, PayPal transaction id, etc.)"
          placeholder="e.g. UTR1234567890"
          confirmLabel="Mark Paid"
          onCancel={() => setPayModal(null)}
          onConfirm={async (text) => { const err = await act("pay", payModal.ids, { referenceNote: text }); if (!err) setPayModal(null); return err; }}
        />
      )}
      {rejectModal && (
        <TextModal
          title="Reject Payout"
          label="Reason"
          placeholder="Why is this being rejected?"
          confirmLabel="Reject"
          onCancel={() => setRejectModal(null)}
          onConfirm={async (text) => { const err = await act("reject", rejectModal.ids, { reason: text }); if (!err) setRejectModal(null); return err; }}
        />
      )}
    </div>
  );
}

export default function AdminPayoutsPanel() {
  const [tab, setTab] = useState<PayoutType>("monthly");
  const [status, setStatus] = useState<"all" | PayoutStatus>("all");
  const [rows, setRows] = useState<PayoutRow[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [endedFestivals, setEndedFestivals] = useState<EndedFestival[]>([]);
  const [endedError, setEndedError] = useState("");
  const [monthInput, setMonthInput] = useState(() => new Date().toISOString().slice(0, 7));
  const [generatingKey, setGeneratingKey] = useState<string | null>(null);
  const [generateMsg, setGenerateMsg] = useState("");
  const [generateIsError, setGenerateIsError] = useState(false);
  const [payModal, setPayModal] = useState<{ ids: string[] } | null>(null);
  const [rejectModal, setRejectModal] = useState<{ ids: string[] } | null>(null);
  const [openOrganizerId, setOpenOrganizerId] = useState<string | null>(null);

  const { loading, failed, reload: load } = usePanelRequest(JSON.stringify([tab, status]), async signal => {
    const params = new URLSearchParams({ type: tab });
    if (status !== "all") params.set("status", status);
    const res = await fetch(`/api/v1/admin/payouts?${params}`, { signal });
    const json = await res.json().catch(() => null);
    if (signal.aborted) return;
    if (!res.ok || !json?.data) {
      setLoadError(json?.error?.message ?? "Could not load payouts.");
      throw new Error("Payouts load failed");
    }
    setLoadError("");
    setRows(json.data);
  }, () => setRows(null));



  const loadEndedFestivals = () => {
    setEndedError("");
    fetch("/api/v1/admin/payouts/ended-festivals")
      .then((r) => r.json().then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok) {
          setEndedFestivals([]);
          setEndedError(json?.error?.message ?? "Could not load ended festivals.");
          return;
        }
        setEndedFestivals(json?.data ?? []);
      })
      .catch(() => {
        setEndedFestivals([]);
        setEndedError("Could not load ended festivals.");
      });
  };
  useEffect(() => {
    if (tab === "festival_end") {
      const t = setTimeout(loadEndedFestivals, 0);
      return () => clearTimeout(t);
    }
  }, [tab]);

  const toggleAll = () => {
    if (!rows) return;
    setSelected((prev) => (prev.size === rows.length ? new Set() : new Set(rows.map((r) => r.id))));
  };
  const toggleOne = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const generateMonthly = async () => {
    setGeneratingKey("monthly");
    setGenerateMsg("");
    setGenerateIsError(false);
    try {
      const res = await fetch("/api/v1/admin/payouts/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "monthly", periodLabel: monthInput }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data) {
        const { created, skippedExisting, skippedNothingToClaim } = json.data;
        setGenerateMsg(
          created > 0
            ? `Created ${created} new payout${created === 1 ? "" : "s"} for ${monthLabel(monthInput)}.`
            : `Nothing new to create for ${monthLabel(monthInput)} — ${skippedExisting} already generated, ${skippedNothingToClaim} had no revenue to claim.`,
        );
        load();
      } else {
        setGenerateIsError(true);
        setGenerateMsg(json?.error?.message ?? "Something went wrong.");
      }
    } catch {
      setGenerateIsError(true);
      setGenerateMsg("Could not generate monthly payouts.");
    } finally {
      setGeneratingKey(null);
    }
  };

  const generateForFestival = async (festivalId: string) => {
    setGeneratingKey(festivalId);
    setActionError("");
    try {
      const res = await fetch("/api/v1/admin/payouts/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "festival_end", festivalId }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        load();
        loadEndedFestivals();
      } else {
        setActionError(json?.error?.message ?? "Could not create payout for this festival.");
      }
    } catch {
      setActionError("Could not create payout for this festival.");
    } finally {
      setGeneratingKey(null);
    }
  };

  const bulk = async (action: "approve" | "pay" | "reject", ids: string[], extra?: { referenceNote?: string; reason?: string }): Promise<string | null> => {
    setActionError("");
    try {
      const res = await fetch("/api/v1/admin/payouts/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, action, ...extra }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = json?.error?.message ?? "Could not update selected payouts.";
        setActionError(msg);
        return msg;
      }
      const failedItems = Array.isArray(json?.data?.failed) ? json.data.failed : [];
      if (failedItems.length > 0) {
        const msg = failedItems[0]?.message ?? `${failedItems.length} payout update(s) failed.`;
        setActionError(msg);
        setSelected(new Set());
        load();
        return msg;
      }
      setSelected(new Set());
      load();
      return null;
    } catch {
      const msg = "Could not update selected payouts.";
      setActionError(msg);
      return msg;
    }
  };

  // Festivals with submissions closed that don't already have a
  // festival_end payout sitting in the list below — these are the ones
  // actually ready to act on, shown up front instead of behind a dropdown.
  const festivalsAwaitingPayout = endedFestivals.filter((f) => !(rows ?? []).some((r) => r.festival?.id === f.id));

  const selectedIds = Array.from(selected);
  const selectedRows = rows?.filter((r) => selected.has(r.id)) ?? [];
  const canApprove = selectedRows.length > 0 && selectedRows.every((r) => r.status === "Pending");
  const canPay = selectedRows.length > 0 && selectedRows.every((r) => r.status === "Approved");
  const canReject = selectedRows.length > 0 && selectedRows.every((r) => r.status === "Pending" || r.status === "Approved");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-black text-slate-900 dark:text-white">Organizer Payouts</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Review what organizers are owed, approve it, and mark it paid once you&apos;ve actually sent the money.
        </p>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => { setTab(t.key); setSelected(new Set()); setExpandedId(null); }}
            title={t.blurb}
            className={`px-4 py-2 rounded-lg text-xs font-bold border transition-all ${tab === t.key ? "border-primary bg-primary/5 text-accent" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 -mt-4">{TABS.find((t) => t.key === tab)?.blurb}</p>

      {tab === "monthly" && (
        <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 p-4 flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Settle which month?</label>
            <input type="month" value={monthInput} onChange={(e) => setMonthInput(e.target.value)} className={`${inputCls} py-1.5`} />
          </div>
          <button
            onClick={generateMonthly}
            disabled={generatingKey === "monthly"}
            className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 disabled:opacity-60"
          >
            {generatingKey === "monthly" ? "Working..." : "Create This Month's Payouts"}
          </button>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
            One click creates a payout for every organizer on monthly settlement who has revenue ready — safe to click again, it skips anyone already done.
          </p>
          {generateMsg && <p className={`w-full text-xs font-semibold ${generateIsError ? "text-red-600 dark:text-red-400" : "text-accent"}`}>{generateMsg}</p>}
        </div>
      )}

      {tab === "festival_end" && endedError && (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{endedError}</p>
          <button type="button" onClick={loadEndedFestivals} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      )}

      {tab === "festival_end" && festivalsAwaitingPayout.length > 0 && (
        <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-800 dark:text-white">Ready to Settle</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Submissions have closed for these festivals — create a payout when you&apos;re ready.</p>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {festivalsAwaitingPayout.map((f) => (
              <div key={f.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-800 dark:text-white truncate">{f.name}</p>
                  <p className="text-xs text-slate-400 truncate">{f.organizer.name} · {f.organizer.email} · submissions closed {fmtDate(f.submissionCloseDate)}</p>
                </div>
                <button
                  onClick={() => generateForFestival(f.id)}
                  disabled={generatingKey === f.id}
                  className="shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 disabled:opacity-60"
                >
                  {generatingKey === f.id ? "Creating..." : "Create Payout"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mr-1">Filter</span>
        {(["all", "Pending", "Approved", "Paid", "Rejected"] as const).map((s) => (
          <button
            key={s}
            onClick={() => { setStatus(s); setSelected(new Set()); setExpandedId(null); }}
            className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${status === s ? "border-primary bg-primary/5 text-accent" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/40"}`}
          >
            {s === "all" ? "All" : s}
          </button>
        ))}
      </div>

      {selectedIds.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap bg-primary/5 border border-primary/20 rounded-xl px-4 py-2.5">
          <span className="text-xs font-bold text-accent">{selectedIds.length} selected</span>
          <button onClick={() => bulk("approve", selectedIds)} disabled={!canApprove} className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-primary disabled:opacity-40">Approve</button>
          <button onClick={() => setPayModal({ ids: selectedIds })} disabled={!canPay} className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-emerald-600 disabled:opacity-40">Mark Paid</button>
          <button onClick={() => setRejectModal({ ids: selectedIds })} disabled={!canReject} className="px-3 py-1.5 rounded-lg text-xs font-bold text-red-500 border border-red-200 disabled:opacity-40">Reject</button>
        </div>
      )}

      {actionError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
          {actionError}
        </div>
      )}

      {loading ? (
        <SkeletonList rows={5} />
      ) : failed || !rows ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Could not load payouts."}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : (
        <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 overflow-hidden">
          <div className="hidden sm:grid grid-cols-[auto_1.4fr_1.2fr_0.9fr_1.3fr_0.8fr_auto] gap-3 items-center px-4 py-2.5 text-left text-[11px] font-bold text-slate-400 uppercase tracking-wide bg-slate-50 dark:bg-slate-800/50">
            <input type="checkbox" checked={!!rows?.length && selected.size === rows.length} onChange={toggleAll} />
            <span>Organizer</span>
            <span>Period</span>
            <span>Net Amount</span>
            <span>Pays To</span>
            <span>Status</span>
            <span></span>
          </div>
          {(rows ?? []).map((r) => (
            <PayoutRowCard
              key={r.id}
              row={r}
              expanded={expandedId === r.id}
              onToggleExpand={() => setExpandedId(expandedId === r.id ? null : r.id)}
              selected={selected.has(r.id)}
              onToggleSelect={() => toggleOne(r.id)}
              onApprove={() => bulk("approve", [r.id])}
              onReject={() => setRejectModal({ ids: [r.id] })}
              onPay={() => setPayModal({ ids: [r.id] })}
              onOpenOrganizer={() => setOpenOrganizerId(r.organizer.id)}
            />
          ))}
          {!rows?.length && <p className="px-4 py-10 text-center text-sm text-slate-400">No payouts found.</p>}
        </div>
      )}

      {payModal && (
        <TextModal
          title="Mark as Paid"
          label="Reference (bank UTR, PayPal transaction id, etc.)"
          placeholder="e.g. UTR1234567890"
          confirmLabel="Mark Paid"
          onCancel={() => setPayModal(null)}
          onConfirm={async (text) => { const err = await bulk("pay", payModal.ids, { referenceNote: text }); if (!err) setPayModal(null); return err; }}
        />
      )}
      {rejectModal && (
        <TextModal
          title="Reject Payout"
          label="Reason"
          placeholder="Why is this being rejected?"
          confirmLabel="Reject"
          onCancel={() => setRejectModal(null)}
          onConfirm={async (text) => { const err = await bulk("reject", rejectModal.ids, { reason: text }); if (!err) setRejectModal(null); return err; }}
        />
      )}

      {openOrganizerId && (
        <OrganizerPayoutModal
          organizerId={openOrganizerId}
          onClose={() => setOpenOrganizerId(null)}
          onAfterAction={load}
        />
      )}
    </div>
  );
}
