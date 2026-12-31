"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import type { CheckoutFlowType } from "@/lib/server/payment-gateway-ledger";

type CashfreeInstance = {
  checkout: (opts: { paymentSessionId: string; redirectTarget?: "_modal" | "_self" | "_blank" }) => Promise<{
    error?: { message?: string };
    paymentDetails?: { paymentMessage?: string };
    redirect?: boolean;
  }>;
};

declare global {
  interface Window {
    Cashfree?: (opts: { mode: "sandbox" | "production" }) => CashfreeInstance;
  }
}

let cashfreeSdkPromise: Promise<boolean> | null = null;

function loadCashfreeSdk(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Cashfree) return Promise.resolve(true);
  if (cashfreeSdkPromise) return cashfreeSdkPromise;
  cashfreeSdkPromise = new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Cashfree));
    script.onerror = () => {
      cashfreeSdkPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });
  return cashfreeSdkPromise;
}

export interface CashfreePayButtonProps {
  flow: CheckoutFlowType;
  amountLabel: string;
  payload: Record<string, unknown>;
  returnPath?: string;
  disabled?: boolean;
  label?: string;
  className?: string;
  onBeforeStart?: () => boolean | Promise<boolean>;
  onVerified?: (data: Record<string, unknown>) => void;
  onError?: (message: string) => void;
}

export default function CashfreePayButton({
  flow,
  amountLabel,
  payload,
  returnPath,
  disabled,
  label,
  className,
  onBeforeStart,
  onVerified,
  onError,
}: CashfreePayButtonProps) {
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
        body: JSON.stringify({ flow, gateway: "cashfree", returnPath, payload }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.data?.paymentSessionId) {
        onError?.(json?.error?.message ?? "Couldn't start Cashfree checkout.");
        setBusy(false);
        return;
      }

      const { intentId, orderId, paymentSessionId, environment } = json.data as {
        intentId: string;
        orderId: string;
        paymentSessionId: string;
        environment: "sandbox" | "production";
      };

      const sdkOk = await loadCashfreeSdk();
      if (!sdkOk || !window.Cashfree) {
        onError?.("Could not load Cashfree Checkout SDK. Please check your connection and retry.");
        setBusy(false);
        return;
      }

      const cf = window.Cashfree({ mode: environment });
      const result = await cf.checkout({ paymentSessionId, redirectTarget: "_modal" });
      if (result?.error) {
        onError?.(result.error.message || "Cashfree checkout was cancelled or failed.");
        setBusy(false);
        return;
      }

      if (result?.paymentDetails) {
        const verifyRes = await fetch("/api/v1/payments/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ intentId, orderId }),
        });
        const verifyJson = await verifyRes.json().catch(() => null);
        if (!verifyRes.ok || !verifyJson?.data) {
          onError?.(verifyJson?.error?.message ?? "Payment verification pending.");
          setBusy(false);
          return;
        }
        onVerified?.(verifyJson.data as Record<string, unknown>);
        window.location.href = `/payment/return?gateway=cashfree&processor=cashfree&intent=${encodeURIComponent(intentId)}&order_id=${encodeURIComponent(orderId)}`;
        return;
      }
      setBusy(false);
    } catch {
      onError?.("Network error starting Cashfree checkout. Please try again.");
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
        "w-full py-2.5 px-4 rounded-xl bg-[#00B894] hover:bg-[#00a383] text-white text-sm font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer shadow-sm"
      }
    >
      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
      <span>{busy ? "Opening Cashfree…" : label ?? `Pay ${amountLabel} with Cashfree`}</span>
    </button>
  );
}
