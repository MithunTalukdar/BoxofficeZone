// Server-only Razorpay Orders API integration (test mode). Key id/secret come
// from the app's Razorpay dashboard API keys — the secret must never reach
// the client, only NEXT_PUBLIC_RAZORPAY_KEY_ID (the public key id) is
// exposed there for the Checkout.js widget.
import crypto from "crypto";

const RAZORPAY_BASE_URL = "https://api.razorpay.com/v1";

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID;
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;
// Distinct from RAZORPAY_KEY_SECRET — configured separately in the Razorpay
// dashboard (Settings → Webhooks) alongside the webhook URL itself. Used
// only to verify inbound webhook calls, never sent to Razorpay.
const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET;

export class RazorpayError extends Error {
  status: number;
  // 500, not 502/504 — Cloudflare silently replaces those specific status
  // codes with its own generic error page, discarding our JSON body, so a
  // legitimate Razorpay API failure would otherwise reach the client as
  // HTML instead of the real error message.
  constructor(message: string, status = 500) {
    super(message);
    this.status = status;
  }
}

// fetch() itself can throw (DNS failure, timeout, connection reset) rather
// than merely resolving to a non-ok Response — every call site below reads
// the response first and only then decides whether to throw RazorpayError,
// so without this a raw network failure would slip past every `instanceof
// RazorpayError` check in the route handlers that call into this module and
// surface as a genuinely uncaught exception (-> HTML error page) instead of
// a normal JSON error.
async function razorpayFetch(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (err) {
    throw new RazorpayError(`Couldn't reach Razorpay: ${err instanceof Error ? err.message : "network error"}.`, 500);
  }
}

function authHeader(): string {
  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
    throw new RazorpayError("Razorpay is not configured on the server.", 500);
  }
  return `Basic ${Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString("base64")}`;
}

// Razorpay amounts are always the smallest currency unit (paise for INR,
// cents for USD) — our own prices are always plain decimal dollars/rupees.
function toSubunits(amount: number): number {
  return Math.round(amount * 100);
}

export type RazorpayOrder = { orderId: string; amount: number; currency: string; keyId: string };

export async function createRazorpayOrder(
  amount: number,
  currency = "USD",
  opts: { receipt?: string; notes?: Record<string, string> } = {},
): Promise<RazorpayOrder> {
  if (!(amount > 0)) throw new RazorpayError("Invalid payment amount.", 400);
  const res = await razorpayFetch(`${RAZORPAY_BASE_URL}/orders`, {
    method: "POST",
    headers: { Authorization: authHeader(), "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: toSubunits(amount),
      currency,
      receipt: opts.receipt?.slice(0, 40),
      notes: opts.notes,
      payment_capture: 1,
    }),
    cache: "no-store",
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.id) {
    throw new RazorpayError(json?.error?.description || "Couldn't create Razorpay order.", 500);
  }
  return { orderId: json.id as string, amount, currency, keyId: RAZORPAY_KEY_ID! };
}

// Confirms the checkout widget's callback payload was genuinely issued by
// Razorpay for this exact order — HMAC-SHA256 of "order_id|payment_id" keyed
// with our key secret, compared against the signature Razorpay returned.
// Signature verification authenticates the reference. Submission orders also
// require confirmation of the capture, amount and currency before fulfillment.
export function verifyRazorpaySignature(input: { orderId: string; paymentId: string; signature: string }): boolean {
  if (!RAZORPAY_KEY_SECRET) throw new RazorpayError("Razorpay is not configured on the server.", 500);
  if (!input.orderId || !input.paymentId || !input.signature) return false;
  const expected = crypto
    .createHmac("sha256", RAZORPAY_KEY_SECRET)
    .update(`${input.orderId}|${input.paymentId}`)
    .digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(input.signature));
  } catch {
    return false;
  }
}

// No currency parameter — Razorpay always refunds in the original payment's
// currency, unlike PayPal which requires it explicitly (refundPayPalCapture).
export async function refundRazorpayPayment(paymentId: string, amount: number, idempotencyKey: string): Promise<{ id: string; status: string }> {
  if (!paymentId) throw new RazorpayError("Missing Razorpay payment id.", 400);
  if (!(amount > 0)) throw new RazorpayError("Invalid refund amount.", 400);
  const res = await razorpayFetch(`${RAZORPAY_BASE_URL}/payments/${encodeURIComponent(paymentId)}/refund`, {
    method: "POST",
    // The idempotency key lets a retried call (lost response, or a
    // retry-from-"failed" RefundRequest) reuse the exact same Razorpay-side
    // refund instead of creating a second one for the same payment.
    headers: { Authorization: authHeader(), "Content-Type": "application/json", "X-Razorpay-Idempotency-Key": idempotencyKey },
    // Amount is always passed explicitly (rather than omitted for a full
    // refund) since the admin may have approved a partial amount — same
    // subunit format as charges (see toSubunits above).
    body: JSON.stringify({ amount: toSubunits(amount) }),
    cache: "no-store",
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.id) {
    throw new RazorpayError(json?.error?.description || "Couldn't refund the Razorpay payment.", 500);
  }
  return { id: json.id as string, status: json.status as string };
}

// Verifies an inbound webhook call actually came from Razorpay — HMAC-SHA256
// of the exact raw request body, keyed with RAZORPAY_WEBHOOK_SECRET,
// compared against the X-Razorpay-Signature header. Returns false (rather
// than throwing) when the secret isn't configured yet, so the webhook route
// can no-op safely instead of processing an unverifiable payload.
export function verifyRazorpayWebhookSignature(rawBody: string, signature: string | null): boolean {
  if (!RAZORPAY_WEBHOOK_SECRET || !signature) return false;
  const expected = crypto.createHmac("sha256", RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}

export function assertRazorpayPayment(input: { orderId?: string; paymentId?: string; signature?: string }): { orderId: string; paymentId: string } {
  const { orderId, paymentId, signature } = input;
  if (!orderId || !paymentId || !signature) {
    throw new RazorpayError("Missing Razorpay payment reference.", 400);
  }
  if (!verifyRazorpaySignature({ orderId, paymentId, signature })) {
    throw new RazorpayError("Razorpay payment could not be verified.", 402);
  }
  return { orderId, paymentId };
}

// Confirm the provider's captured amount before fulfilling a submission order.
export async function confirmRazorpayCapture(orderId: string, paymentId: string, total: number, currency: string) {
  const response = await razorpayFetch(`${RAZORPAY_BASE_URL}/payments/${encodeURIComponent(paymentId)}`, {
    method: "GET",
    headers: { Authorization: authHeader() },
    cache: "no-store",
  });
  const payment = await response.json().catch(() => null);
  if (!response.ok || payment?.id !== paymentId || payment.order_id !== orderId
    || payment.status !== "captured" || payment.captured !== true || payment.amount_refunded !== 0
    || payment.amount !== toSubunits(total) || payment.currency !== currency) {
    throw new RazorpayError("Payment is not captured for this order and total.", 402);
  }
}
