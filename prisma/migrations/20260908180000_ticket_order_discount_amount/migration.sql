-- Records each TicketOrder row's own share of any coupon discount applied
-- at checkout. A coupon is applied once to the whole cart, so previously
-- `total`/`unitPrice` stayed pure face value with no way to recover what a
-- specific row actually collected — refund logic (buyer cancellation page,
-- admin refund panel) was reading `total` as if it were the paid amount and
-- so could try to refund more than the gateway actually captured whenever a
-- coupon was used. `total - discountAmount` is the true amount paid for a
-- row. Existing rows default to 0 (no retroactive backfill — the true
-- per-row discount for historical orders isn't recoverable from data on
-- hand), matching pre-coupon behavior for anything already booked.

ALTER TABLE "ticket_order" ADD COLUMN "discountAmount" DECIMAL(10,2) NOT NULL DEFAULT 0;
