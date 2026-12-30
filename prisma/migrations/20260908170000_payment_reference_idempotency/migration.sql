-- Guards against a double-click or retried checkout re-processing the same
-- already-captured/verified payment into a second membership grant,
-- invite-credit grant, donation, or ticket-order line. Nullable columns
-- still allow unlimited NULLs (wallet/admin/free rows never set these), so
-- this only ever blocks a real payment reference being reused.

CREATE UNIQUE INDEX "membership_subscription_paypalCaptureId_key" ON "membership_subscription"("paypalCaptureId");
CREATE UNIQUE INDEX "membership_subscription_razorpayPaymentId_key" ON "membership_subscription"("razorpayPaymentId");

CREATE UNIQUE INDEX "invite_credit_purchase_paypalCaptureId_key" ON "invite_credit_purchase"("paypalCaptureId");
CREATE UNIQUE INDEX "invite_credit_purchase_razorpayPaymentId_key" ON "invite_credit_purchase"("razorpayPaymentId");

CREATE UNIQUE INDEX "donation_paypalCaptureId_key" ON "donation"("paypalCaptureId");
CREATE UNIQUE INDEX "donation_razorpayPaymentId_key" ON "donation"("razorpayPaymentId");

-- Composite with ticketTypeId: one payment legitimately backs several rows
-- (one per ticket type in the cart), just never twice for the same type.
CREATE UNIQUE INDEX "ticket_order_paypalCaptureId_ticketTypeId_key" ON "ticket_order"("paypalCaptureId", "ticketTypeId");
CREATE UNIQUE INDEX "ticket_order_razorpayPaymentId_ticketTypeId_key" ON "ticket_order"("razorpayPaymentId", "ticketTypeId");
