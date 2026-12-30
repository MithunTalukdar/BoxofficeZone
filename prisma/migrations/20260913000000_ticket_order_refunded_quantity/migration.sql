-- ticket_order.quantity/total/discountAmount always reflect the original
-- purchase face value now (refund finalization no longer shrinks them);
-- refundedQuantity tracks the cumulative count of tickets refunded so
-- "active" state can be derived as quantity - refundedQuantity.
ALTER TABLE "ticket_order" ADD COLUMN "refundedQuantity" INTEGER NOT NULL DEFAULT 0;
