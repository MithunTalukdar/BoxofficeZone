"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";

const ENTITY_LABEL: Record<string, string> = {
  MarketingBooking: "marketing booking",
  Donation: "donation",
};

export default function RefundRequestClient() {
  const params = useSearchParams();
  const type = params.get("type") ?? "";
  const id = params.get("id") ?? "";
  const token = params.get("token") ?? "";
  const label = ENTITY_LABEL[type] ?? "item";

  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<"idle" | "done" | "error">("idle");
  const [error, setError] = useState("");

  const invalid = !type || !id || !token || !ENTITY_LABEL[type];

  const submit = async () => {
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/v1/public/refund-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entityType: type, entityId: id, token, reason: reason.trim() || undefined }),
      });
      if (res.ok) {
        setResult("done");
      } else {
        const json = await res.json().catch(() => null);
        setError(json?.error?.message ?? "Something went wrong.");
        setResult("error");
      }
    } catch {
      setError("Something went wrong.");
      setResult("error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="account-page max-w-lg mx-auto px-4 pt-32 pb-24">
      <div className="glass rounded-lg p-8 text-center space-y-4">
        {invalid ? (
          <>
            <h1 className="text-lg font-black text-slate-900 dark:text-white">Invalid Link</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              This refund request link is missing information or malformed. Please use the link from your confirmation email.
            </p>
          </>
        ) : result === "done" ? (
          <>
            <div className="w-14 h-14 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto">
              <svg className="w-7 h-7 text-emerald-500" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h1 className="text-lg font-black text-slate-900 dark:text-white">Request Received</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Your refund/cancellation request for this {label} is now pending admin review. We&rsquo;ll email you once it&rsquo;s resolved.
            </p>
          </>
        ) : (
          <>
            <h1 className="text-lg font-black text-slate-900 dark:text-white">Request a Refund</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Are you sure you want to request a refund/cancellation for this {label}? This sends a request to our team for review — nothing is refunded automatically.
            </p>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Reason (optional)"
              className="w-full text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3.5 py-2 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/20 resize-none"
            />
            {result === "error" && <p className="text-xs text-red-500">{error}</p>}
            <button
              onClick={submit}
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-bold text-white btn-red shadow-md transition-all disabled:opacity-60"
            >
              {submitting ? "Submitting…" : "Yes, Request Refund"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
