"use client";

import { useEffect, useRef, useState } from "react";

type RazorpayInstance = { open: () => void; on: (event: string, cb: (...args: unknown[]) => void) => void };
type RazorpayConstructor = new (options: Record<string, unknown>) => RazorpayInstance;

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

let sdkPromise: Promise<void> | null = null;
function loadRazorpaySdk(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.Razorpay) return Promise.resolve();
  if (!sdkPromise) {
    sdkPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        sdkPromise = null;
        reject(new Error("Failed to load Razorpay."));
      };
      document.body.appendChild(script);
    });
  }
  return sdkPromise;
}

export type RazorpayApproval = { razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string };

// Opens Razorpay's own Checkout overlay — createOrder asks our backend to
// price + open a real Razorpay order (server-computed amount, never trusted
// from the client), onApprove hands the signed payment payload back to the
// caller to finalize the purchase once the signature is verified server-side.
export default function RazorpayPayButton({
  amountLabel,
  createOrder,
  onApprove,
  onError,
  disabled,
  name = "BoxOfficeZone",
  description,
}: {
  amountLabel: string;
  createOrder: () => Promise<{ orderId: string; amount: number; currency: string; keyId: string }>;
  onApprove: (approval: RazorpayApproval) => Promise<void>;
  onError: (message: string) => void;
  disabled?: boolean;
  name?: string;
  description?: string;
}) {
  const [sdkReady, setSdkReady] = useState(false);
  const [opening, setOpening] = useState(false);

  const createOrderRef = useRef(createOrder);
  const onApproveRef = useRef(onApprove);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    createOrderRef.current = createOrder;
    onApproveRef.current = onApprove;
    onErrorRef.current = onError;
  });

  useEffect(() => {
    let cancelled = false;
    loadRazorpaySdk()
      .then(() => {
        if (!cancelled) setSdkReady(true);
      })
      .catch(() => {
        if (!cancelled) onErrorRef.current("Couldn't load Razorpay. Please try again.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleClick = async () => {
    if (!window.Razorpay) return;
    setOpening(true);
    try {
      const order = await createOrderRef.current();
      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: Math.round(order.amount * 100),
        currency: order.currency,
        name,
        description,
        order_id: order.orderId,
        theme: { color: "#2E6EE1" },
        handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          try {
            await onApproveRef.current({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
          } catch (err) {
            onErrorRef.current(err instanceof Error ? err.message : "Payment could not be completed.");
          } finally {
            setOpening(false);
          }
        },
        modal: {
          ondismiss: () => setOpening(false),
        },
      });
      rzp.on("payment.failed", () => {
        onErrorRef.current("Razorpay payment failed. Please try again.");
        setOpening(false);
      });
      rzp.open();
    } catch (err) {
      onErrorRef.current(err instanceof Error ? err.message : "Couldn't start Razorpay checkout.");
      setOpening(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled || !sdkReady || opening}
      aria-label={`Continue checkout — pay ${amountLabel} with Razorpay`}
      title={`Pay ${amountLabel} with Razorpay`}
      className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-bold text-white shadow-md transition-all disabled:opacity-60 disabled:cursor-not-allowed"
      style={{ backgroundColor: "#2E6EE1" }}
    >
      {opening ? "Processing…" : "Continue Checkout"}
    </button>
  );
}
