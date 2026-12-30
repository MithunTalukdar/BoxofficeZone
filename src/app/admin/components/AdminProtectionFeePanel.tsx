"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";

type ProtectionConfig = { ticketProtectionPct: number; submissionProtectionPct: number };
type PerkConfig = { submissionProtectionFreeForPro: boolean; submissionProtectionFreeForPremium: boolean };
type RefundCutoffConfig = {
  ticketNonProtectedRefundPct: number;
  submissionNonProtectedRefundPct: number;
  ticketNonProtectedWindowHours: number;
  ticketProtectedWindowDaysBeforeEvent: number;
  ticketNonProtectedProcessingFeePct: number;
};

const inputCls =
  "w-28 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";
const labelCls = "block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wide";

// The "Protection" add-on rate — a buyer/submitter-paid checkout option that
// guarantees a fuller refund later. Independent of the BoxOfficeZone
// ticket/submission fee cut (Ticket Fees / Submission Fees panels) — this is
// money the buyer or submitter opts into paying for themselves.
export default function AdminProtectionFeePanel() {
  const [saved, setSaved] = useState<ProtectionConfig | null>(null);
  const [ticketPct, setTicketPct] = useState("");
  const [submissionPct, setSubmissionPct] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [error, setError] = useState("");

  const [savedCutoffs, setSavedCutoffs] = useState<RefundCutoffConfig | null>(null);
  const [ticketCutoffPct, setTicketCutoffPct] = useState("");
  const [submissionCutoffPct, setSubmissionCutoffPct] = useState("");
  const [ticketWindowHours, setTicketWindowHours] = useState("");
  const [protectedWindowDays, setProtectedWindowDays] = useState("");
  const [processingFeePct, setProcessingFeePct] = useState("");
  const [savingCutoffs, setSavingCutoffs] = useState(false);
  const [savedCutoffsFlash, setSavedCutoffsFlash] = useState(false);
  const [cutoffError, setCutoffError] = useState("");

  const [savedPerks, setSavedPerks] = useState<PerkConfig | null>(null);
  const [freePro, setFreePro] = useState(false);
  const [freePremium, setFreePremium] = useState(true);
  const [savingPerks, setSavingPerks] = useState(false);
  const [savedPerksFlash, setSavedPerksFlash] = useState(false);
  const [perkError, setPerkError] = useState("");

  const load = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/admin/finance/protection-fee")
      .then((r) => r.json().then((j) => ({ ok: r.ok, j })))
      .then(({ ok, j }) => {
        if (!ok || !j?.data) {
          setLoadError(j?.error?.message ?? "Could not load protection fee settings.");
          return;
        }
        setSaved(j.data);
        setTicketPct(String(j.data.ticketProtectionPct));
        setSubmissionPct(String(j.data.submissionProtectionPct));
        setSavedCutoffs({
          ticketNonProtectedRefundPct: Number(j.data.ticketNonProtectedRefundPct),
          submissionNonProtectedRefundPct: Number(j.data.submissionNonProtectedRefundPct),
          ticketNonProtectedWindowHours: Number(j.data.ticketNonProtectedWindowHours ?? 24),
          ticketProtectedWindowDaysBeforeEvent: Number(j.data.ticketProtectedWindowDaysBeforeEvent ?? 7),
          ticketNonProtectedProcessingFeePct: Number(j.data.ticketNonProtectedProcessingFeePct ?? 5),
        });
        setTicketCutoffPct(String(j.data.ticketNonProtectedRefundPct));
        setSubmissionCutoffPct(String(j.data.submissionNonProtectedRefundPct));
        setTicketWindowHours(String(j.data.ticketNonProtectedWindowHours ?? 24));
        setProtectedWindowDays(String(j.data.ticketProtectedWindowDaysBeforeEvent ?? 7));
        setProcessingFeePct(String(j.data.ticketNonProtectedProcessingFeePct ?? 5));
        setSavedPerks(j.data);
        setFreePro(!!j.data.submissionProtectionFreeForPro);
        setFreePremium(!!j.data.submissionProtectionFreeForPremium);
      })
      .catch(() => setLoadError("Could not load protection fee settings."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, []);

  const dirty =
    !!saved && (Number(ticketPct) !== saved.ticketProtectionPct || Number(submissionPct) !== saved.submissionProtectionPct);

  const handleSave = async () => {
    const t = Number(ticketPct);
    const s = Number(submissionPct);
    if (!Number.isFinite(t) || t < 0 || t > 100 || !Number.isFinite(s) || s < 0 || s > 100) {
      setError("Enter percentages between 0 and 100.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/v1/admin/finance/protection-fee", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticketProtectionPct: t, submissionProtectionPct: s }),
      });
      if (res.ok) {
        setSaved({ ticketProtectionPct: t, submissionProtectionPct: s });
        setSavedFlash(true);
        setTimeout(() => setSavedFlash(false), 1500);
      } else {
        const json = await res.json().catch(() => null);
        setError(json?.error?.message ?? "Something went wrong.");
      }
    } catch {
      setError("Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const cutoffsDirty =
    !!savedCutoffs &&
    (Number(ticketCutoffPct) !== savedCutoffs.ticketNonProtectedRefundPct ||
      Number(submissionCutoffPct) !== savedCutoffs.submissionNonProtectedRefundPct ||
      Number(ticketWindowHours) !== savedCutoffs.ticketNonProtectedWindowHours ||
      Number(protectedWindowDays) !== savedCutoffs.ticketProtectedWindowDaysBeforeEvent ||
      Number(processingFeePct) !== savedCutoffs.ticketNonProtectedProcessingFeePct);

  const handleSaveCutoffs = async () => {
    const t = Number(ticketCutoffPct);
    const s = Number(submissionCutoffPct);
    const hrs = Number(ticketWindowHours);
    const days = Number(protectedWindowDays);
    const fee = Number(processingFeePct);
    if (!Number.isFinite(t) || t < 0 || t > 100 || !Number.isFinite(s) || s < 0 || s > 100 || !Number.isFinite(fee) || fee < 0 || fee > 100) {
      setCutoffError("Enter percentages between 0 and 100.");
      return;
    }
    if (!Number.isInteger(hrs) || hrs < 0 || hrs > 8760) {
      setCutoffError("Enter unprotected cancellation window hours (0–8,760).");
      return;
    }
    if (!Number.isInteger(days) || days < 0 || days > 365) {
      setCutoffError("Enter protected cancellation window days (0–365).");
      return;
    }
    const payload: RefundCutoffConfig = {
      ticketNonProtectedRefundPct: t,
      submissionNonProtectedRefundPct: s,
      ticketNonProtectedWindowHours: hrs,
      ticketProtectedWindowDaysBeforeEvent: days,
      ticketNonProtectedProcessingFeePct: fee,
    };
    setSavingCutoffs(true);
    setCutoffError("");
    try {
      const res = await fetch("/api/v1/admin/finance/protection-fee", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setSavedCutoffs(payload);
        setSavedCutoffsFlash(true);
        setTimeout(() => setSavedCutoffsFlash(false), 1500);
      } else {
        const json = await res.json().catch(() => null);
        setCutoffError(json?.error?.message ?? "Something went wrong.");
      }
    } catch {
      setCutoffError("Something went wrong.");
    } finally {
      setSavingCutoffs(false);
    }
  };

  const perksDirty = !!savedPerks && (freePro !== savedPerks.submissionProtectionFreeForPro || freePremium !== savedPerks.submissionProtectionFreeForPremium);

  const handleSavePerks = async () => {
    setSavingPerks(true);
    setPerkError("");
    try {
      const res = await fetch("/api/v1/admin/finance/protection-fee", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionProtectionFreeForPro: freePro, submissionProtectionFreeForPremium: freePremium }),
      });
      if (res.ok) {
        setSavedPerks({ submissionProtectionFreeForPro: freePro, submissionProtectionFreeForPremium: freePremium });
        setSavedPerksFlash(true);
        setTimeout(() => setSavedPerksFlash(false), 1500);
      } else {
        const json = await res.json().catch(() => null);
        setPerkError(json?.error?.message ?? "Something went wrong.");
      }
    } catch {
      setPerkError("Something went wrong.");
    } finally {
      setSavingPerks(false);
    }
  };

  return (
    <div className="space-y-2">
      <div>
        <h2 className="text-base font-black text-slate-900 dark:text-white">Protection Fees</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          The optional &quot;Protection&quot; add-on shown at checkout — buyers and submitters can pay this rate on top of their
          order for a guaranteed fuller refund later. Charged as a percentage of the ticket or submission subtotal.
        </p>
      </div>

      {loading ? (
        <SkeletonList rows={3} />
      ) : loadError || !saved ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3 max-w-md">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Settings unavailable."}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : (
        <div className="flex flex-col gap-5 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40 max-w-md">
          <div className="flex items-end gap-4">
            <div>
              <label className={labelCls}>Ticket Protection (%)</label>
              <input type="number" min="0" max="100" step="0.1" className={inputCls} value={ticketPct} onChange={(e) => setTicketPct(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Submission Protection (%)</label>
              <input type="number" min="0" max="100" step="0.1" className={inputCls} value={submissionPct} onChange={(e) => setSubmissionPct(e.target.value)} />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleSave}
              disabled={saving || !dirty}
              className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-50"
            >
              {saving ? "Saving…" : savedFlash ? "Saved" : "Save"}
            </button>
            <p className="text-[11px] text-slate-400">
              Current: Ticket {saved.ticketProtectionPct}% · Submission {saved.submissionProtectionPct}%
            </p>
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>
      )}

      <div className="pt-4">
        <h2 className="text-base font-black text-slate-900 dark:text-white">Refund Cutoffs</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          What an <strong>unprotected</strong> cancellation/withdrawal gets refunded — a protected request always gets 100% back.
          Independent of the Protection pricing above; this is what actually gets paid out, not what protection costs.
        </p>
      </div>

      {loading ? (
        <SkeletonList rows={3} />
      ) : loadError || !savedCutoffs ? (
        <p className="text-xs text-slate-400">Refund cutoff settings unavailable.</p>
      ) : (
        <div className="flex flex-col gap-5 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40 max-w-2xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Ticket Refund Cutoff (%)</label>
              <input type="number" min="0" max="100" step="0.1" className={inputCls} value={ticketCutoffPct} onChange={(e) => setTicketCutoffPct(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Submission Refund Cutoff (%)</label>
              <input type="number" min="0" max="100" step="0.1" className={inputCls} value={submissionCutoffPct} onChange={(e) => setSubmissionCutoffPct(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Unprotected Fee (%)</label>
              <input type="number" min="0" max="100" step="0.1" className={inputCls} value={processingFeePct} onChange={(e) => setProcessingFeePct(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Unprotected Window (hrs)</label>
              <input type="number" min="0" max="8760" step="1" className={inputCls} value={ticketWindowHours} onChange={(e) => setTicketWindowHours(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Protected Window (days pre-event)</label>
              <input type="number" min="0" max="365" step="1" className={inputCls} value={protectedWindowDays} onChange={(e) => setProtectedWindowDays(e.target.value)} />
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={handleSaveCutoffs}
              disabled={savingCutoffs || !cutoffsDirty}
              className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-50"
            >
              {savingCutoffs ? "Saving…" : savedCutoffsFlash ? "Saved" : "Save"}
            </button>
            <p className="text-[11px] text-slate-400">
              Current: Ticket {savedCutoffs.ticketNonProtectedRefundPct}% ({savedCutoffs.ticketNonProtectedWindowHours}h window, {savedCutoffs.ticketNonProtectedProcessingFeePct}% fee) · Protected {savedCutoffs.ticketProtectedWindowDaysBeforeEvent}d before event · Submission {savedCutoffs.submissionNonProtectedRefundPct}%
            </p>
          </div>
          {cutoffError && <p className="text-xs text-red-500">{cutoffError}</p>}
        </div>
      )}

      <div className="pt-4">
        <h2 className="text-base font-black text-slate-900 dark:text-white">Plan Perks</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Which creator plans get <strong>Submission Protection included for free</strong> — no add-on fee, and their submissions
          are treated as protected (100% refund on withdrawal). Creators on the Standard (free) plan can still buy it at the rate above.
        </p>
      </div>

      {loading ? (
        <SkeletonList rows={2} />
      ) : loadError || !savedPerks ? (
        <p className="text-xs text-slate-400">Plan perk settings unavailable.</p>
      ) : (
        <div className="flex flex-col gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40 max-w-md">
          {([
            { label: "Pro plan", value: freePro, set: setFreePro },
            { label: "Premium plan", value: freePremium, set: setFreePremium },
          ] as const).map((row) => (
            <label key={row.label} className="flex items-center justify-between gap-4 cursor-pointer">
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">Free Submission Protection for {row.label}</span>
              <input type="checkbox" checked={row.value} onChange={(e) => row.set(e.target.checked)} className="w-4 h-4 accent-primary" />
            </label>
          ))}
          <div className="flex items-center gap-3">
            <button
              onClick={handleSavePerks}
              disabled={savingPerks || !perksDirty}
              className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-50"
            >
              {savingPerks ? "Saving…" : savedPerksFlash ? "Saved" : "Save"}
            </button>
            <p className="text-[11px] text-slate-400">
              Current: Pro {savedPerks.submissionProtectionFreeForPro ? "free" : "paid"} · Premium {savedPerks.submissionProtectionFreeForPremium ? "free" : "paid"}
            </p>
          </div>
          {perkError && <p className="text-xs text-red-500">{perkError}</p>}
        </div>
      )}
    </div>
  );
}
