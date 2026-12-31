"use client";

import { useState } from "react";
import { CreditCard, Loader2 } from "lucide-react";
import type { CheckoutFlowType } from "@/lib/server/payment-gateway-ledger";

export interface CardPayButtonProps {
  flow: CheckoutFlowType;
  amountLabel: string;
  payload: Record<string, unknown>;
  returnPath?: string;
  disabled?: boolean;
  label?: string;
  className?: string;
  onBeforeStart?: () => boolean | Promise<boolean>;
  onVerified?: (data: Record<string, unknown>) => void;
  onRazorpayFallback?: () => void;
  onError?: (message: string) => void;
}

/**
 * PCI-DSS-compliant Credit / Debit Card checkout trigger.
 * Never collects or stores raw card numbers/CVVs on BoxOfficeZone servers —
 * routes securely through Stripe Checkout (preferred), Cashfree card mode,
 * or Razorpay fallback when only Razorpay keys are configured.
 */
export default function CardPayButton({
  flow,
  amountLabel,
  payload,
  returnPath,
  disabled,
  label,
  className,
  onBeforeStart,
  onVerified,
  onRazorpayFallback,
  onError,
}: CardPayButtonProps) {
  const [busy, setBusy] = useState(false);

  const handleClick = async () => {
    if (disabled || busy) return;
    if (onBeforeStart) {
      const ok = await onBeforeStart();
      if (!ok) return;
    }
    setBusy(true);
    onError?.("");
    try {
      const res = await fetch("/api/v1/payments/intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ flow, gateway: "card", returnPath, payload }),
      });
      const json = await res.json().catch(() => null);
      if (res.status === 422 && json?.error?.code === "USE_RAZORPAY_FALLBACK" && onRazorpayFallback) {
        setBusy(false);
        onRazorpayFallback();
        return;
      }
      if (!res.ok || !json?.data) {
        onError?.(json?.error?.message ?? "Credit/Debit Card checkout is not configured yet.");
        setBusy(false);
        return;
      }

      if (json.data.processor === "stripe" && json.data.url) {
        window.location.href = String(json.data.url);
        return;
      }

      if (json.data.processor === "cashfree" && json.data.paymentSessionId) {
        const { intentId, orderId, paymentSessionId, environment } = json.data as {
          intentId: string;
          orderId: string;
          paymentSessionId: string;
          environment: "sandbox" | "production";
        };
        if (!window.Cashfree) {
          await new Promise<void>((resolve) => {
            const s = document.createElement("script");
            s.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
            s.async = true;
            s.onload = () => resolve();
            s.onerror = () => resolve();
            document.body.appendChild(s);
          });
        }
        if (!window.Cashfree) {
          onError?.("Could not load secure card checkout SDK. Please retry.");
          setBusy(false);
          return;
        }
        const cf = window.Cashfree({ mode: environment });
        const result = await cf.checkout({ paymentSessionId, redirectTarget: "_modal" });
        if (result?.error) {
          onError?.(result.error.message || "Card checkout was cancelled.");
          setBusy(false);
          return;
        }
        if (result?.paymentDetails) {
          const vRes = await fetch("/api/v1/payments/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ intentId, orderId }),
          });
          const vJson = await vRes.json().catch(() => null);
          if (!vRes.ok || !vJson?.data) {
            onError?.(vJson?.error?.message ?? "Card payment verification pending.");
            setBusy(false);
            return;
          }
          onVerified?.(vJson.data as Record<string, unknown>);
          window.location.href = `/payment/return?gateway=card&processor=cashfree&intent=${encodeURIComponent(intentId)}&order_id=${encodeURIComponent(orderId)}`;
          return;
        }
      }
      setBusy(false);
    } catch {
      onError?.("Network error starting card checkout. Please try again.");
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled || busy}
      className={
        className ??
        "w-full py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-white hover:opacity-90 text-white dark:text-slate-900 text-sm font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer shadow-sm"
      }
    >
      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
      <span>{busy ? "Opening Card Checkout…" : label ?? `Pay ${amountLabel} by Card`}</span>
    </button>
  );
}
