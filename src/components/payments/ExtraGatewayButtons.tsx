"use client";

import StripePayButton from "@/components/StripePayButton";
import CashfreePayButton from "@/components/CashfreePayButton";
import CardPayButton from "@/components/CardPayButton";
import type { CheckoutFlowType } from "@/lib/server/payment-gateway-ledger";

export interface ExtraGatewayButtonsProps {
  flow: CheckoutFlowType;
  amountLabel: string;
  payload: Record<string, unknown>;
  returnPath?: string;
  disabled?: boolean;
  onBeforeStart?: () => boolean | Promise<boolean>;
  onError?: (message: string) => void;
  onRazorpayFallback?: () => void;
  compact?: boolean;
}

/**
 * Reusable strip providing Credit / Debit Card, Stripe, and Cashfree options
 * alongside existing PayPal / Razorpay buttons across all 10 checkout flows.
 */
export default function ExtraGatewayButtons({
  flow,
  amountLabel,
  payload,
  returnPath,
  disabled,
  onBeforeStart,
  onError,
  onRazorpayFallback,
  compact,
}: ExtraGatewayButtonsProps) {
  return (
    <div className={compact ? "space-y-2" : "space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800"}>
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
        Credit Card · Stripe · Cashfree
      </p>
      <div className={compact ? "grid grid-cols-1 gap-2" : "grid grid-cols-1 sm:grid-cols-3 gap-2"}>
        <CardPayButton
          flow={flow}
          amountLabel={amountLabel}
          payload={payload}
          returnPath={returnPath}
          disabled={disabled}
          onBeforeStart={onBeforeStart}
          onRazorpayFallback={onRazorpayFallback}
          onError={onError}
          label={compact ? `Card (${amountLabel})` : "Credit / Debit Card"}
          className="w-full py-2.5 px-3 rounded-xl bg-slate-900 dark:bg-white hover:opacity-90 text-white dark:text-slate-900 text-xs font-bold flex items-center justify-center gap-1.5 transition-all disabled:opacity-60 cursor-pointer"
        />
        <StripePayButton
          flow={flow}
          amountLabel={amountLabel}
          payload={payload}
          returnPath={returnPath}
          disabled={disabled}
          onBeforeStart={onBeforeStart}
          onError={onError}
          label={compact ? `Stripe (${amountLabel})` : "Stripe"}
          className="w-full py-2.5 px-3 rounded-xl bg-[#635BFF] hover:bg-[#534bf0] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all disabled:opacity-60 cursor-pointer"
        />
        <CashfreePayButton
          flow={flow}
          amountLabel={amountLabel}
          payload={payload}
          returnPath={returnPath}
          disabled={disabled}
          onBeforeStart={onBeforeStart}
          onError={onError}
          label={compact ? `Cashfree (${amountLabel})` : "Cashfree"}
          className="w-full py-2.5 px-3 rounded-xl bg-[#00B894] hover:bg-[#00a383] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all disabled:opacity-60 cursor-pointer"
        />
      </div>
      <p className="text-[10px] text-slate-400 leading-relaxed">
        Visa, Mastercard, RuPay, Amex, UPI &amp; Netbanking via PCI-DSS hosted checkout — raw card numbers are never stored on our servers.
      </p>
    </div>
  );
}
