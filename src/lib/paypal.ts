// Server-only PayPal Orders v2 integration. Client id/secret come from the
// app's PayPal REST app credentials — secret must never reach the client,
// only NEXT_PUBLIC_PAYPAL_CLIENT_ID (the public client id) is exposed there.
const PAYPAL_ENV = process.env.PAYPAL_ENV === "sandbox" ? "sandbox" : "live";
const PAYPAL_BASE_URL = PAYPAL_ENV === "sandbox" ? "https://api-m.sandbox.paypal.com" : "https://api-m.paypal.com";

const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID;
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET;
// The webhook's own id, from the PayPal dashboard (Apps & Credentials → your
// app → Webhooks) — distinct from the client id/secret, required by PayPal's
// verify-webhook-signature API to confirm an inbound call is genuinely theirs.
const PAYPAL_WEBHOOK_ID = process.env.PAYPAL_WEBHOOK_ID;

export class PayPalError extends Error {
  status: number;
  // 500, not 502/504 — Cloudflare silently replaces those specific status
  // codes with its own generic error page, discarding our JSON body, so a
  // legitimate PayPal API failure would otherwise reach the client as HTML
  // instead of the real error message.
  constructor(message: string, status = 500) {
    super(message);
    this.status = status;
  }
}

// fetch() itself can throw (DNS failure, timeout, connection reset) rather
// than merely resolving to a non-ok Response — every call site below reads
// the response first and only then decides whether to throw PayPalError, so
// without this a raw network failure would slip past every `instanceof
// PayPalError` check in the route handlers that call into this module and
// surface as a genuinely uncaught exception (-> HTML error page) instead of
// a normal JSON error.
async function paypalFetch(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (err) {
    throw new PayPalError(`Couldn't reach PayPal: ${err instanceof Error ? err.message : "network error"}.`, 500);
  }
}

type CachedToken = { token: string; expiresAt: number };
let cachedToken: CachedToken | null = null;

async function getAccessToken(): Promise<string> {
  if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) {
    throw new PayPalError("PayPal is not configured on the server.", 500);
  }
  if (cachedToken && cachedToken.expiresAt > Date.now() + 30_000) {
    return cachedToken.token;
  }
  const res = await paypalFetch(`${PAYPAL_BASE_URL}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.access_token) {
    throw new PayPalError("Couldn't authenticate with PayPal.", 500);
  }
  cachedToken = { token: json.access_token, expiresAt: Date.now() + Number(json.expires_in ?? 300) * 1000 };
  return cachedToken.token;
}

export async function createPayPalOrder(
  amount: number,
  currency = "USD",
  opts: { referenceId?: string; description?: string } = {},
): Promise<{ orderId: string }> {
  if (!(amount > 0)) throw new PayPalError("Invalid payment amount.", 400);
  const token = await getAccessToken();
  const res = await paypalFetch(`${PAYPAL_BASE_URL}/v2/checkout/orders`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: opts.referenceId,
          description: opts.description?.slice(0, 127),
          amount: { currency_code: currency, value: amount.toFixed(2) },
        },
      ],
    }),
    cache: "no-store",
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.id) {
    throw new PayPalError(json?.message || "Couldn't create PayPal order.", 500);
  }
  return { orderId: json.id as string };
}

export type PayPalCapture = {
  status: string;
  captureId: string;
  amount: number;
  currency: string;
  payerEmail?: string;
};

export async function capturePayPalOrder(orderId: string): Promise<PayPalCapture> {
  if (!orderId) throw new PayPalError("Missing PayPal order id.", 400);
  const token = await getAccessToken();
  let res = await paypalFetch(`${PAYPAL_BASE_URL}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    cache: "no-store",
  });
  let json = await res.json().catch(() => null);

  // A duplicate onApprove (double-click, retry) re-captures an order PayPal
  // already settled — fetch the existing order instead of failing the
  // purchase outright, since the payment did in fact go through.
  const alreadyCaptured = !res.ok && Array.isArray(json?.details) && json.details.some((d: { issue?: string }) => d.issue === "ORDER_ALREADY_CAPTURED");
  if (alreadyCaptured) {
    res = await paypalFetch(`${PAYPAL_BASE_URL}/v2/checkout/orders/${encodeURIComponent(orderId)}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    json = await res.json().catch(() => null);
  }

  if (!res.ok || !json) {
    throw new PayPalError(json?.message || "PayPal payment could not be captured.", 500);
  }

  const capture = json.purchase_units?.[0]?.payments?.captures?.[0];
  const status: string | undefined = capture?.status ?? json.status;
  const value = capture ? Number(capture.amount?.value) : undefined;
  const currency: string | undefined = capture?.amount?.currency_code;

  if (status !== "COMPLETED" || value === undefined || Number.isNaN(value) || !currency) {
    throw new PayPalError("PayPal payment was not completed.", 402);
  }

  return {
    status,
    captureId: capture.id as string,
    amount: value,
    currency,
    payerEmail: json.payer?.email_address as string | undefined,
  };
}

export async function refundPayPalCapture(captureId: string, amount: number, currency: string, idempotencyKey: string): Promise<{ id: string; status: string }> {
  if (!captureId) throw new PayPalError("Missing PayPal capture id.", 400);
  if (!(amount > 0)) throw new PayPalError("Invalid refund amount.", 400);
  const token = await getAccessToken();
  const res = await paypalFetch(`${PAYPAL_BASE_URL}/v2/payments/captures/${encodeURIComponent(captureId)}/refund`, {
    method: "POST",
    // PayPal's own idempotency mechanism for this endpoint — a retried call
    // (lost response, or a retry-from-"failed" RefundRequest) with the same
    // key returns the original refund instead of creating a second one.
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "PayPal-Request-Id": idempotencyKey },
    body: JSON.stringify({ amount: { value: amount.toFixed(2), currency_code: currency } }),
    cache: "no-store",
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.id) {
    throw new PayPalError(json?.message || "Couldn't refund the PayPal capture.", 500);
  }
  return { id: json.id as string, status: json.status as string };
}

// Verifies an inbound webhook call actually came from PayPal — there's no
// simple HMAC here (unlike Razorpay); PayPal requires round-tripping the
// transmission headers plus the raw event body through their own
// verify-webhook-signature API. Returns false (rather than throwing) when
// PAYPAL_WEBHOOK_ID isn't configured yet, so the webhook route can no-op
// safely instead of processing an unverifiable payload.
export async function verifyPayPalWebhookSignature(headers: {
  authAlgo: string | null;
  certUrl: string | null;
  transmissionId: string | null;
  transmissionSig: string | null;
  transmissionTime: string | null;
}, rawBody: string): Promise<boolean> {
  if (!PAYPAL_WEBHOOK_ID) return false;
  if (!headers.authAlgo || !headers.certUrl || !headers.transmissionId || !headers.transmissionSig || !headers.transmissionTime) return false;
  let webhookEvent: unknown;
  try {
    webhookEvent = JSON.parse(rawBody);
  } catch {
    return false;
  }
  try {
    const token = await getAccessToken();
    const res = await paypalFetch(`${PAYPAL_BASE_URL}/v1/notifications/verify-webhook-signature`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        auth_algo: headers.authAlgo,
        cert_url: headers.certUrl,
        transmission_id: headers.transmissionId,
        transmission_sig: headers.transmissionSig,
        transmission_time: headers.transmissionTime,
        webhook_id: PAYPAL_WEBHOOK_ID,
        webhook_event: webhookEvent,
      }),
      cache: "no-store",
    });
    const json = await res.json().catch(() => null);
    return res.ok && json?.verification_status === "SUCCESS";
  } catch {
    return false;
  }
}

// Defense against a tampered client: the amount actually captured by PayPal
// must match what the server computed the order to be worth, within a cent
// of rounding slack.
export function assertPayPalAmountMatches(captured: { amount: number; currency: string }, expectedAmount: number, expectedCurrency = "USD") {
  const diff = Math.abs(captured.amount - expectedAmount);
  if (diff > 0.01 || captured.currency !== expectedCurrency) {
    throw new PayPalError("The PayPal payment amount doesn't match the order total.", 402);
  }
}
