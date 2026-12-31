"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import type { CheckoutFlowType } from "@/lib/server/payment-gateway-ledger";

export interface StripePayButtonProps {
  flow: CheckoutFlowType;
  amountLabel: string;
  payload: Record<string, unknown>;
  returnPath?: string;
  disabled?: boolean;
  label?: string;
  className?: string;
  onBeforeStart?: () => boolean | Promise<boolean>;
  onError?: (message: string) => void;
}

export default function StripePayButton({
  flow,
  amountLabel,
  payload,
  returnPath,
  disabled,
  label,
  className,
  onBeforeStart,
  onError,
}: StripePayButtonProps) {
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
        body: JSON.stringify({ flow, gateway: "stripe", returnPath, payload }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.data?.url) {
        onError?.(json?.error?.message ?? "Couldn't start Stripe checkout.");
        setBusy(false);
        return;
      }
      window.location.href = String(json.data.url);
    } catch {
      onError?.("Network error starting Stripe checkout. Please try again.");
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
        "w-full py-2.5 px-4 rounded-xl bg-[#635BFF] hover:bg-[#534bf0] text-white text-sm font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-60 cursor-pointer shadow-sm"
      }
    >
      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
      <span>{busy ? "Redirecting to Stripe…" : label ?? `Pay ${amountLabel} with Stripe`}</span>
    </button>
  );
}
