import test from "node:test";
import assert from "node:assert/strict";
import { ticketSummary } from "../src/lib/ticket-summary";

test("flat discounts keep their face value until conversion", () => {
  assert.deepEqual(ticketSummary([{ price: 7.5, quantity: 1 }], { code: "FIX", fixed: true, discount: 2 }, false, 0, 2),
    { basePrice: 15, discount: 4, grandTotal: 11, free: false, platformFee: 0, protectionFee: 0 });
});

test("fractional coupon and individual fee lines survive checkout and receipt rounding", () => {
  const ticket = { price: 1.25, quantity: 1, feePct: 10, absorbFees: false };
  const summary = ticketSummary([ticket, ticket, { ...ticket, absorbFees: true }], { code: "RATE", fixed: false, discount: 20 }, true, 4, 1);
  assert.equal(summary.platformFee, 0.26);
  assert.equal(summary.discount, 0.75);
  assert.equal(summary.protectionFee, 0.15);
  assert.equal(summary.grandTotal, 3.41);
});

test("discount capped at face value cannot turn paid tickets into free inventory", () => {
  const ticket = { price: 1.05, quantity: 1 };
  const capped = ticketSummary([ticket], { code: "CAP", fixed: true, discount: 2 }, false, 0, 1);
  assert.equal(capped.discount, 1.05);
  assert.equal(capped.grandTotal, 0);
  assert.equal(capped.free, false);
  assert.ok(ticketSummary([{ ...ticket, price: 0 }], null, false, 0, 1).free);
});
