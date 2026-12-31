// Server-only Stripe REST API integration (zero external SDK dependency).
// Never expose STRIPE_SECRET_KEY or STRIPE_WEBHOOK_SECRET to client bundles.
import crypto from "node:crypto";

const STRIPE_BASE_URL = "https://api.stripe.com/v1";

// Currencies where Stripe expects whole units instead of cents/paise.
const ZERO_DECIMAL_CURRENCIES = new Set([
  "BIF", "CLP", "DJF", "GNF", "JPY", "KMF", "KRW", "MGA",
  "PYG", "RWF", "UGX", "VND", "VUV", "XAF", "XOF", "XPF",
]);

export class StripeError extends Error {
  status: number;
  // Use 500/503 (never 502/504) so Cloudflare preserves our JSON error body.
  constructor(message: string, status = 500) {
    super(message);
    this.status = status;
  }
}

export function isStripeConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.STRIPE_SECRET_KEY?.trim());
}

export function toStripeSubunits(amount: number, currency: string): number {
  const code = currency.toUpperCase();
  return ZERO_DECIMAL_CURRENCIES.has(code) ? Math.round(amount) : Math.round(amount * 100);
}

export function fromStripeSubunits(subunits: number, currency: string): number {
  const code = currency.toUpperCase();
  return ZERO_DECIMAL_CURRENCIES.has(code) ? subunits : Math.round(subunits) / 100;
}

function getSecretKey(): string {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) {
    throw new StripeError(
      "Stripe is not configured on the server yet. Please add STRIPE_SECRET_KEY in environment settings.",
      503,
    );
  }
  return key;
}

async function stripeFetch(path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(`${STRIPE_BASE_URL}${path}`, init);
  } catch (err) {
    throw new StripeError(
      `Couldn't reach Stripe: ${err instanceof Error ? err.message : "network error"}.`,
      500,
    );
  }
}

export type CreateStripeSessionInput = {
  amount: number;
  currency: string;
  productName: string;
  description?: string;
  customerEmail?: string;
  successUrl: string;
  cancelUrl: string;
  cardOnly?: boolean;
  metadata?: Record<string, string>;
  clientReferenceId?: string;
};

export type StripeCheckoutSession = {
  sessionId: string;
  url: string;
  paymentStatus: string;
  status: string;
  amountTotal: number;
  currency: string;
  paymentIntentId: string | null;
  customerEmail: string | null;
  metadata: Record<string, string>;
};

export async function createStripeCheckoutSession(
  input: CreateStripeSessionInput,
): Promise<{ sessionId: string; url: string }> {
  if (!(input.amount > 0)) throw new StripeError("Invalid payment amount.", 400);
  const key = getSecretKey();
  const currency = input.currency.toUpperCase();
  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("success_url", input.successUrl);
  form.set("cancel_url", input.cancelUrl);
  form.set("payment_method_types[0]", "card");
  if (!input.cardOnly) {
    form.set("payment_method_types[1]", "link");
  }
  form.set("line_items[0][quantity]", "1");
  form.set("line_items[0][price_data][currency]", currency.toLowerCase());
  form.set("line_items[0][price_data][unit_amount]", String(toStripeSubunits(input.amount, currency)));
  form.set("line_items[0][price_data][product_data][name]", input.productName.slice(0, 120));
  if (input.description) {
    form.set("line_items[0][price_data][product_data][description]", input.description.slice(0, 240));
  }
  if (input.customerEmail) form.set("customer_email", input.customerEmail);
  if (input.clientReferenceId) form.set("client_reference_id", input.clientReferenceId.slice(0, 190));
  if (input.metadata) {
    for (const [k, v] of Object.entries(input.metadata)) {
      form.set(`metadata[${k}]`, v.slice(0, 490));
    }
  }

  const res = await stripeFetch("/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form.toString(),
    cache: "no-store",
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.id || !json?.url) {
    throw new StripeError(json?.error?.message || "Couldn't create Stripe checkout session.", 500);
  }
  return { sessionId: String(json.id), url: String(json.url) };
}

export async function retrieveStripeCheckoutSession(sessionId: string): Promise<StripeCheckoutSession> {
  if (!sessionId || !/^cs_[a-zA-Z0-9_]+$/.test(sessionId)) {
    throw new StripeError("Invalid Stripe session id.", 400);
  }
  const key = getSecretKey();
  const res = await stripeFetch(
    `/checkout/sessions/${encodeURIComponent(sessionId)}?expand[]=payment_intent.latest_charge`,
    {
      method: "GET",
      headers: { Authorization: `Bearer ${key}` },
      cache: "no-store",
    },
  );
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.id) {
    throw new StripeError(json?.error?.message || "Couldn't verify Stripe checkout session.", 500);
  }
  const currency = String(json.currency ?? "usd").toUpperCase();
  const pi = json.payment_intent;
  const paymentIntentId = typeof pi === "string" ? pi : typeof pi?.id === "string" ? pi.id : null;
  return {
    sessionId: String(json.id),
    url: String(json.url ?? ""),
    paymentStatus: String(json.payment_status ?? ""),
    status: String(json.status ?? ""),
    amountTotal: fromStripeSubunits(Number(json.amount_total ?? 0), currency),
    currency,
    paymentIntentId,
    customerEmail: json.customer_details?.email ?? json.customer_email ?? null,
    metadata: (json.metadata && typeof json.metadata === "object" ? json.metadata : {}) as Record<string, string>,
  };
}

export function assertStripeSessionPaid(
  session: StripeCheckoutSession,
  expectedAmount: number,
  expectedCurrency: string,
): { paymentId: string; sessionId: string } {
  if (session.paymentStatus !== "paid" || session.status !== "complete") {
    throw new StripeError("Stripe payment has not been completed.", 402);
  }
  if (session.currency !== expectedCurrency.toUpperCase()) {
    throw new StripeError("Stripe payment currency does not match this order.", 402);
  }
  const expectedSubunits = toStripeSubunits(expectedAmount, expectedCurrency);
  const actualSubunits = toStripeSubunits(session.amountTotal, session.currency);
  if (Math.abs(actualSubunits - expectedSubunits) > 1) {
    throw new StripeError("Stripe payment amount does not match this order.", 402);
  }
  const paymentId = session.paymentIntentId || session.sessionId;
  return { paymentId, sessionId: session.sessionId };
}

export async function refundStripePayment(
  paymentIntentId: string,
  amount: number,
  currency: string,
  idempotencyKey: string,
): Promise<{ id: string; status: string }> {
  if (!paymentIntentId) throw new StripeError("Missing Stripe payment intent id.", 400);
  if (!(amount > 0)) throw new StripeError("Invalid refund amount.", 400);
  const key = getSecretKey();
  const form = new URLSearchParams();
  if (paymentIntentId.startsWith("ch_")) {
    form.set("charge", paymentIntentId);
  } else {
    form.set("payment_intent", paymentIntentId);
  }
  form.set("amount", String(toStripeSubunits(amount, currency)));

  const res = await stripeFetch("/refunds", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Idempotency-Key": idempotencyKey.slice(0, 250),
    },
    body: form.toString(),
    cache: "no-store",
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.id) {
    throw new StripeError(json?.error?.message || "Couldn't refund the Stripe payment.", 500);
  }
  return { id: String(json.id), status: String(json.status ?? "pending") };
}

// Verifies Stripe's `Stripe-Signature` header (`t=<ts>,v1=<hex>`) using
// HMAC-SHA256 over `<timestamp>.<rawBody>` with timing-safe equality and
// a 5-minute replay tolerance window. Returns false if secret is unset.
export function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  opts: { secret?: string; toleranceSeconds?: number; nowSeconds?: number } = {},
): boolean {
  const secret = (opts.secret ?? process.env.STRIPE_WEBHOOK_SECRET)?.trim();
  if (!secret || !signatureHeader) return false;

  const parts = signatureHeader.split(",").map((p) => p.trim());
  const timestampStr = parts.find((p) => p.startsWith("t="))?.slice(2);
  const signatures = parts.filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!timestampStr || !/^\d+$/.test(timestampStr) || signatures.length === 0) return false;

  const timestamp = Number(timestampStr);
  const nowSec = opts.nowSeconds ?? Math.floor(Date.now() / 1000);
  const tolerance = opts.toleranceSeconds ?? 300;
  if (Math.abs(nowSec - timestamp) > tolerance) return false;

  const expectedHex = crypto
    .createHmac("sha256", secret)
    .update(`${timestampStr}.${rawBody}`, "utf8")
    .digest("hex");
  const expectedBuf = Buffer.from(expectedHex, "utf8");

  return signatures.some((sig) => {
    const sigBuf = Buffer.from(sig, "utf8");
    return sigBuf.length === expectedBuf.length && crypto.timingSafeEqual(expectedBuf, sigBuf);
  });
}
