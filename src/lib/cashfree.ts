// Server-only Cashfree Payments PG API v2025-01-01 integration (zero SDK deps).
// Never expose CASHFREE_APP_ID or CASHFREE_SECRET_KEY to client bundles.
import crypto from "node:crypto";

const CASHFREE_API_VERSION = "2025-01-01";

export class CashfreeError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.status = status;
  }
}

export function getCashfreeMode(env: NodeJS.ProcessEnv = process.env): "sandbox" | "production" {
  return env.CASHFREE_ENV?.trim().toLowerCase() === "production" ? "production" : "sandbox";
}

function getCashfreeBaseUrl(): string {
  return getCashfreeMode() === "production"
    ? "https://api.cashfree.com/pg"
    : "https://sandbox.cashfree.com/pg";
}

export function isCashfreeConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.CASHFREE_APP_ID?.trim() && env.CASHFREE_SECRET_KEY?.trim());
}

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const appId = process.env.CASHFREE_APP_ID?.trim();
  const secretKey = process.env.CASHFREE_SECRET_KEY?.trim();
  if (!appId || !secretKey) {
    throw new CashfreeError(
      "Cashfree is not configured on the server yet. Please add CASHFREE_APP_ID and CASHFREE_SECRET_KEY in environment settings.",
      503,
    );
  }
  return {
    "x-client-id": appId,
    "x-client-secret": secretKey,
    "x-api-version": CASHFREE_API_VERSION,
    "Content-Type": "application/json",
    ...(extra ?? {}),
  };
}

async function cashfreeFetch(path: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(`${getCashfreeBaseUrl()}${path}`, init);
  } catch (err) {
    throw new CashfreeError(
      `Couldn't reach Cashfree: ${err instanceof Error ? err.message : "network error"}.`,
      500,
    );
  }
}

export type CashfreeOrderResult = {
  orderId: string;
  cfOrderId: string;
  paymentSessionId: string;
  amount: number;
  currency: string;
  environment: "sandbox" | "production";
};

export async function createCashfreeOrder(input: {
  orderId: string;
  amount: number;
  currency: string;
  customerId: string;
  customerEmail: string;
  customerPhone?: string;
  customerName?: string;
  returnUrl: string;
  notifyUrl?: string;
  orderNote?: string;
  cardOnly?: boolean;
}): Promise<CashfreeOrderResult> {
  if (!(input.amount > 0)) throw new CashfreeError("Invalid payment amount.", 400);
  const rounded = Math.round(input.amount * 100) / 100;
  const cleanPhone = (input.customerPhone ?? "").replace(/\D/g, "").slice(-10);
  const phone = cleanPhone.length === 10 ? cleanPhone : "9999999999";
  const safeCustomerId = input.customerId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 48) || "boz_guest";
  const body: Record<string, unknown> = {
    order_id: input.orderId,
    order_amount: rounded,
    order_currency: input.currency.toUpperCase(),
    customer_details: {
      customer_id: safeCustomerId,
      customer_email: input.customerEmail,
      customer_phone: phone,
      ...(input.customerName ? { customer_name: input.customerName.slice(0, 90) } : {}),
    },
    order_meta: {
      return_url: input.returnUrl,
      ...(input.notifyUrl ? { notify_url: input.notifyUrl } : {}),
      ...(input.cardOnly ? { payment_methods: "cc,dc" } : {}),
    },
    ...(input.orderNote ? { order_note: input.orderNote.slice(0, 190) } : {}),
  };

  const res = await cashfreeFetch("/orders", {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.payment_session_id || !json?.order_id) {
    throw new CashfreeError(json?.message || "Couldn't create Cashfree order.", 500);
  }
  return {
    orderId: String(json.order_id),
    cfOrderId: String(json.cf_order_id ?? json.order_id),
    paymentSessionId: String(json.payment_session_id),
    amount: Number(json.order_amount ?? rounded),
    currency: String(json.order_currency ?? input.currency).toUpperCase(),
    environment: getCashfreeMode(),
  };
}

export async function confirmCashfreeOrderPaid(
  orderId: string,
  expectedAmount: number,
  expectedCurrency: string,
): Promise<{ orderId: string; paymentId: string; amount: number; currency: string; paymentMethod: string }> {
  if (!orderId || !/^[a-zA-Z0-9_-]{4,64}$/.test(orderId)) {
    throw new CashfreeError("Invalid Cashfree order id.", 400);
  }
  const [orderRes, paymentsRes] = await Promise.all([
    cashfreeFetch(`/orders/${encodeURIComponent(orderId)}`, {
      method: "GET",
      headers: authHeaders(),
      cache: "no-store",
    }),
    cashfreeFetch(`/orders/${encodeURIComponent(orderId)}/payments`, {
      method: "GET",
      headers: authHeaders(),
      cache: "no-store",
    }),
  ]);
  const order = await orderRes.json().catch(() => null);
  const payments = (await paymentsRes.json().catch(() => [])) as Array<Record<string, unknown>>;

  if (!orderRes.ok || !order?.order_id) {
    throw new CashfreeError(order?.message || "Couldn't verify Cashfree order.", 500);
  }
  const orderCurrency = String(order.order_currency ?? "").toUpperCase();
  const orderAmount = Number(order.order_amount ?? 0);
  if (String(order.order_status ?? "").toUpperCase() !== "PAID") {
    throw new CashfreeError("Cashfree payment has not been completed yet.", 402);
  }
  if (orderCurrency !== expectedCurrency.toUpperCase() || Math.abs(orderAmount - expectedAmount) > 0.01) {
    throw new CashfreeError("Cashfree payment amount or currency does not match this order.", 402);
  }

  const successPayment = Array.isArray(payments)
    ? payments.find((p) => String(p.payment_status ?? "").toUpperCase() === "SUCCESS")
    : undefined;
  const paymentId = String(successPayment?.cf_payment_id ?? order.cf_order_id ?? order.order_id);
  const paymentMethod =
    typeof successPayment?.payment_group === "string" ? successPayment.payment_group : "cashfree";

  return { orderId: String(order.order_id), paymentId, amount: orderAmount, currency: orderCurrency, paymentMethod };
}

export async function refundCashfreeOrder(
  orderId: string,
  amount: number,
  refundId: string,
  note?: string,
): Promise<{ id: string; status: string }> {
  if (!orderId) throw new CashfreeError("Missing Cashfree order id.", 400);
  if (!(amount > 0)) throw new CashfreeError("Invalid refund amount.", 400);
  const cleanRefundId = refundId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 40);
  const res = await cashfreeFetch(`/orders/${encodeURIComponent(orderId)}/refunds`, {
    method: "POST",
    headers: authHeaders({ "x-idempotency-key": cleanRefundId }),
    body: JSON.stringify({
      refund_amount: Math.round(amount * 100) / 100,
      refund_id: cleanRefundId,
      refund_note: (note ?? "BoxOfficeZone refund").slice(0, 95),
    }),
    cache: "no-store",
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.cf_refund_id) {
    throw new CashfreeError(json?.message || "Couldn't refund the Cashfree order.", 500);
  }
  return {
    id: String(json.cf_refund_id),
    status: String(json.refund_status ?? "PENDING"),
  };
}

// Verifies Cashfree webhooks: Base64(HMAC-SHA256(timestamp + rawBody, webhookSecret)).
// Returns false if secret or headers are missing (fail-closed).
export function verifyCashfreeWebhookSignature(
  rawBody: string,
  timestamp: string | null,
  signature: string | null,
  secretOverride?: string,
): boolean {
  const secret = (secretOverride ?? process.env.CASHFREE_WEBHOOK_SECRET ?? process.env.CASHFREE_SECRET_KEY)?.trim();
  if (!secret || !timestamp || !signature) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}${rawBody}`, "utf8")
    .digest("base64");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature.trim(), "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
