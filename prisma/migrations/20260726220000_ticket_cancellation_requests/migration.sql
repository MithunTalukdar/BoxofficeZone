-- Buyer-submitted cancellation requests now go through organizer approval
-- instead of processing instantly. These columns track the pending/rejected
-- request separately from the actual refund fields above, which only get
-- populated once the organizer approves.
ALTER TABLE "ticket_order" ADD COLUMN "cancellationStatus" TEXT;
ALTER TABLE "ticket_order" ADD COLUMN "cancellationRequestedQty" INTEGER;
ALTER TABLE "ticket_order" ADD COLUMN "cancellationRequestedAt" TIMESTAMP(3);
ALTER TABLE "ticket_order" ADD COLUMN "cancellationRefundMethod" TEXT;
ALTER TABLE "ticket_order" ADD COLUMN "cancellationEstimatedRefund" DECIMAL(10,2);
