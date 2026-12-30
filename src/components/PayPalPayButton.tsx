"use client";

import { useEffect, useRef, useState } from "react";

type PayPalButtonsInstance = { render: (el: HTMLElement) => void; close?: () => void };
type PayPalNamespace = { Buttons: (config: Record<string, unknown>) => PayPalButtonsInstance };

declare global {
  interface Window {
    paypal?: PayPalNamespace;
  }
}

let sdkPromise: Promise<void> | null = null;
function loadPayPalSdk(clientId: string): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.paypal) return Promise.resolve();
  if (!sdkPromise) {
    sdkPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=USD&intent=capture`;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        sdkPromise = null;
        reject(new Error("Failed to load PayPal."));
      };
      document.body.appendChild(script);
    });
  }
  return sdkPromise;
}

// Renders PayPal's own Smart Payment Buttons — createOrder asks our backend
// to price + open a real PayPal order (server-computed amount, never
// trusted from the client), onApprove hands the approved order id back to
// the caller to finalize the purchase once PayPal's capture is verified.
export default function PayPalPayButton({
  createOrder,
  onApprove,
  onError,
  disabled,
}: {
  createOrder: () => Promise<string>;
  onApprove: (orderId: string) => Promise<void>;
  onError: (message: string) => void;
  disabled?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [sdkReady, setSdkReady] = useState(false);

  // Keep the latest callbacks in refs so the render effect below doesn't
  // have to depend on (and re-mount the buttons for) new function
  // identities on every parent re-render.
  const createOrderRef = useRef(createOrder);
  const onApproveRef = useRef(onApprove);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    createOrderRef.current = createOrder;
    onApproveRef.current = onApprove;
    onErrorRef.current = onError;
  });

  const clientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    loadPayPalSdk(clientId)
      .then(() => {
        if (!cancelled) setSdkReady(true);
      })
      .catch(() => {
        if (!cancelled) onErrorRef.current("Couldn't load PayPal. Please try again.");
      });
    return () => {
      cancelled = true;
    };
  }, [clientId]);

  useEffect(() => {
    if (!sdkReady || disabled || !containerRef.current || !window.paypal) return;
    const el = containerRef.current;
    el.innerHTML = "";
    const buttons = window.paypal.Buttons({
      style: { layout: "vertical", color: "gold", shape: "rect", label: "paypal", height: 45 },
      createOrder: async () => {
        try {
          return await createOrderRef.current();
        } catch (err) {
          onErrorRef.current(err instanceof Error ? err.message : "Couldn't start PayPal checkout.");
          throw err;
        }
      },
      onApprove: async (data: { orderID: string }) => {
        try {
          await onApproveRef.current(data.orderID);
        } catch (err) {
          onErrorRef.current(err instanceof Error ? err.message : "Payment could not be completed.");
        }
      },
      onError: () => onErrorRef.current("PayPal encountered an error. Please try again."),
    });
    buttons.render(el);
    return () => {
      try {
        buttons.close?.();
      } catch {
        /* already unmounted */
      }
    };
  }, [sdkReady, disabled]);

  if (!clientId) {
    return <p className="text-xs text-red-500">PayPal isn&apos;t configured. Please choose another payment method.</p>;
  }

  return <div ref={containerRef} className={disabled ? "opacity-50 pointer-events-none" : ""} />;
}
