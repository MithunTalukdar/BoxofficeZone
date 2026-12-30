-- Self-service ticket cancellation: full refund when the order has Ticket
-- Protection, otherwise a partial refund after the standard cancellation fee.
ALTER TABLE "ticket_order" ADD COLUMN "cancelledAt" TIMESTAMP(3);
ALTER TABLE "ticket_order" ADD COLUMN "refundMethod" TEXT;
ALTER TABLE "ticket_order" ADD COLUMN "refundAmount" DECIMAL(10,2);
