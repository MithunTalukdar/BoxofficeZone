import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";
import { z } from "zod";
import {
  toStripeSubunits,
  fromStripeSubunits,
  verifyStripeWebhookSignature,
  assertStripeSessionPaid,
} from "../src/lib/stripe";
import { verifyCashfreeWebhookSignature } from "../src/lib/cashfree";
import {
  PAYOUT_METHOD_KEYS,
  containsRawCardNumber,
  formatMaskedPayoutDestination,
  formatPayoutMethodLabel,
  payoutExtrasFieldsSchema,
  validateExtraPayoutMethod,
  cleanExtraFieldsForMethod,
} from "../src/lib/server/payout-method-extras";

test("Stripe subunit conversion handles standard and zero-decimal currencies", () => {
  assert.equal(toStripeSubunits(19.99, "USD"), 1999);
  assert.equal(fromStripeSubunits(1999, "USD"), 19.99);
  assert.equal(toStripeSubunits(2500, "JPY"), 2500);
  assert.equal(fromStripeSubunits(2500, "JPY"), 2500);
  assert.equal(toStripeSubunits(1000, "KRW"), 1000);
  assert.equal(toStripeSubunits(499.5, "INR"), 49950);
});

test("Stripe webhook HMAC verification enforces signature, timestamp, and fail-closed secret", () => {
  const secret = "whsec_test_unit_secret_123456";
  const body = JSON.stringify({ id: "evt_1", type: "checkout.session.completed" });
  const now = 1_760_000_000;
  const sigHex = crypto.createHmac("sha256", secret).update(`${now}.${body}`, "utf8").digest("hex");
  const header = `t=${now},v1=${sigHex}`;

  assert.equal(verifyStripeWebhookSignature(body, header, { secret, nowSeconds: now }), true);
  assert.equal(verifyStripeWebhookSignature(body, header, { secret, nowSeconds: now + 299 }), true);
  assert.equal(verifyStripeWebhookSignature(body, header, { secret, nowSeconds: now + 301 }), false);
  assert.equal(verifyStripeWebhookSignature(body + " ", header, { secret, nowSeconds: now }), false);
  assert.equal(verifyStripeWebhookSignature(body, header, { secret: "", nowSeconds: now }), false);
  assert.equal(verifyStripeWebhookSignature(body, null, { secret, nowSeconds: now }), false);
});

test("Stripe session assertion verifies paid status, currency, and exact amount", () => {
  const ok = assertStripeSessionPaid(
    {
      sessionId: "cs_test_123",
      url: "https://checkout.stripe.com/pay/cs_test_123",
      paymentStatus: "paid",
      status: "complete",
      amountTotal: 25.5,
      currency: "USD",
      paymentIntentId: "pi_test_123",
      customerEmail: "a@example.com",
      metadata: {},
    },
    25.5,
    "USD",
  );
  assert.equal(ok.paymentId, "pi_test_123");

  assert.throws(
    () =>
      assertStripeSessionPaid(
        {
          sessionId: "cs_test_123",
          url: "",
          paymentStatus: "unpaid",
          status: "open",
          amountTotal: 25.5,
          currency: "USD",
          paymentIntentId: null,
          customerEmail: null,
          metadata: {},
        },
        25.5,
        "USD",
      ),
    /not been completed/i,
  );
});

test("Cashfree webhook HMAC verification enforces base64 digest and fail-closed secret", () => {
  const secret = "cf_wh_test_secret_abcdef";
  const ts = "1760000000000";
  const body = JSON.stringify({ type: "PAYMENT_SUCCESS_WEBHOOK", data: { order: { order_id: "boz_123" } } });
  const sig = crypto.createHmac("sha256", secret).update(`${ts}${body}`, "utf8").digest("base64");

  assert.equal(verifyCashfreeWebhookSignature(body, ts, sig, secret), true);
  assert.equal(verifyCashfreeWebhookSignature(body + "x", ts, sig, secret), false);
  assert.equal(verifyCashfreeWebhookSignature(body, ts, sig, ""), false);
  assert.equal(verifyCashfreeWebhookSignature(body, null, sig, secret), false);
});

test("Payout method validation supports stripe, cashfree, card and blocks raw PANs", () => {
  const schema = z
    .object({ method: z.enum(PAYOUT_METHOD_KEYS), ...payoutExtrasFieldsSchema })
    .superRefine((b, ctx) => validateExtraPayoutMethod(b, ctx));

  // Valid Stripe
  assert.equal(schema.safeParse({ method: "stripe", stripeAccountId: "acct_1Abc123" }).success, true);
  assert.equal(schema.safeParse({ method: "stripe", stripeAccountId: "bad_id" }).success, false);

  // Valid Cashfree
  assert.equal(schema.safeParse({ method: "cashfree", cashfreeUpi: "fest@upi" }).success, true);
  assert.equal(schema.safeParse({ method: "cashfree" }).success, false);

  // Valid Card (last 4 only) & raw PAN blocked
  assert.equal(
    schema.safeParse({ method: "card", cardAccountHolder: "Riya Sen", cardNetwork: "Visa", cardLast4: "4242" }).success,
    true,
  );
  assert.equal(
    schema.safeParse({ method: "card", cardAccountHolder: "Riya Sen", cardLast4: "4242424242424242" }).success,
    false,
  );
  assert.equal(containsRawCardNumber("4242 4242 4242 4242"), true);
  assert.equal(containsRawCardNumber("4242"), false);

  // Cleaning and masking
  const cardClean = cleanExtraFieldsForMethod("card", {
    cardAccountHolder: "Riya Sen",
    cardNetwork: "Visa",
    cardLast4: "4242",
    stripeAccountId: "acct_should_not_leak",
  });
  assert.equal(cardClean.stripeAccountId, undefined);
  assert.equal(formatMaskedPayoutDestination({ method: "card", ...cardClean }), "Visa •••• 4242");
  assert.equal(formatPayoutMethodLabel("stripe"), "Stripe");
  assert.equal(formatPayoutMethodLabel("cashfree"), "Cashfree");
  assert.equal(formatPayoutMethodLabel("card"), "Credit / Debit Card");
});
