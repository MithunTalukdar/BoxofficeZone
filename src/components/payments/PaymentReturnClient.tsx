"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, AlertTriangle, ArrowLeft, ShieldCheck } from "lucide-react";
import { InlineLoadingBar } from "@/components/dashboard/WorkspaceAccessLoader";

type VerifiedPayload = {
  intentId: string;
  flow: string;
  requestedGateway: string;
  processor: string;
  amount: number;
  currency: string;
  paymentId: string;
  returnPath: string;
  summary: Record<string, unknown>;
};

export default function PaymentReturnClient() {
  const params = useSearchParams();
  const intentId = params.get("intent") ?? "";
  const sessionId = params.get("session_id") ?? undefined;
  const orderId = params.get("order_id") ?? undefined;

  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const [data, setData] = useState<VerifiedPayload | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!intentId) return;
    let cancelled = false;
    fetch("/api/v1/payments/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ intentId, sessionId, orderId }),
    })
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (cancelled) return;
        if (!res.ok || !json?.data) {
          setErrorMsg(json?.error?.message ?? "We could not confirm this payment yet.");
          setState("error");
          return;
        }
        setData(json.data as VerifiedPayload);
        setState("ok");
      })
      .catch(() => {
        if (cancelled) return;
        setErrorMsg("Network error while verifying payment. Please refresh this page.");
        setState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [intentId, sessionId, orderId]);

  const effectiveState = !intentId ? "error" : state;
  const effectiveError = !intentId ? "Missing payment reference." : errorMsg;

  const methodLabel =
    data?.requestedGateway === "card"
      ? `Credit / Debit Card (${data.processor})`
      : data?.requestedGateway === "cashfree"
      ? "Cashfree"
      : data?.requestedGateway === "stripe"
      ? "Stripe"
      : data?.processor ?? "";

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-2xl space-y-6">
        {effectiveState === "loading" && (
          <div className="space-y-4 text-center">
            <ShieldCheck className="w-12 h-12 mx-auto text-primary animate-pulse" />
            <h1 className="text-xl font-black text-slate-900 dark:text-white">Verifying Your Payment</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Confirming securely with the payment processor. Please do not close this tab.
            </p>
            <InlineLoadingBar label="Confirming transaction…" />
          </div>
        )}

        {effectiveState === "ok" && data && (
          <div className="space-y-5 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-900 dark:text-white">Payment Confirmed</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Your order has been verified and saved.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 text-left text-sm space-y-2">
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Method</span>
                <span className="font-bold text-slate-900 dark:text-white capitalize">{methodLabel}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Amount</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {data.currency} {data.amount.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Reference</span>
                <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 break-all">
                  {String(data.summary.bookingRef ?? data.summary.ticketCode ?? data.paymentId)}
                </span>
              </div>
            </div>
            <Link
              href={data.returnPath || "/"}
              className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-primary text-white text-sm font-bold hover:opacity-95 transition-opacity"
            >
              <ArrowLeft className="w-4 h-4" /> Continue to BoxOfficeZone
            </Link>
          </div>
        )}

        {effectiveState === "error" && (
          <div className="space-y-5 text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 dark:text-white">Payment Verification Pending</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{effectiveError}</p>
            </div>
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to BoxOfficeZone
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
