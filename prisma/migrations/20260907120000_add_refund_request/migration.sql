-- Foundation for the unified refund system (docs/refund-system-plan.md).
-- RefundRequest is a polymorphic table every refundable transaction type
-- (TicketOrder, Submission, MembershipSubscription, MarketingBooking,
-- Donation) funnels through — no foreign keys, since the target model
-- differs per row (see entityType), same convention as Notification's
-- existing polymorphic references.

-- AlterTable
ALTER TABLE "wallet_adjustment" ADD COLUMN     "refundRequestId" TEXT;

-- AlterTable: admin-configurable non-protected refund cutoffs, replacing the
-- hardcoded NON_PROTECTED_REFUND_RATE constant for tickets and giving
-- submissions an equivalent for the first time.
ALTER TABLE "platform_setting" ADD COLUMN     "ticketNonProtectedRefundPct" DECIMAL(5,2) NOT NULL DEFAULT 30;
ALTER TABLE "platform_setting" ADD COLUMN     "submissionNonProtectedRefundPct" DECIMAL(5,2) NOT NULL DEFAULT 0;

-- AlterTable: submission payment references (previously discarded after
-- checkout verification) + whether the submitter paid for Submission
-- Protection, mirroring TicketOrder's existing shape.
ALTER TABLE "submission" ADD COLUMN     "paidVia" TEXT,
ADD COLUMN     "razorpayOrderId" TEXT,
ADD COLUMN     "razorpayPaymentId" TEXT,
ADD COLUMN     "paypalOrderId" TEXT,
ADD COLUMN     "paypalCaptureId" TEXT,
ADD COLUMN     "submissionProtection" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable: resolved-refund mirror fields, set once a RefundRequest
-- against the row resolves.
ALTER TABLE "donation" ADD COLUMN     "refundedAt" TIMESTAMP(3),
ADD COLUMN     "refundAmount" DECIMAL(10,2);

ALTER TABLE "marketing_booking" ADD COLUMN     "refundedAt" TIMESTAMP(3),
ADD COLUMN     "refundAmount" DECIMAL(10,2);

-- CreateTable
CREATE TABLE "refund_request" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "requestedById" TEXT NOT NULL,
    "requestedByRole" TEXT NOT NULL,
    "reason" TEXT,
    "requestedAmount" DECIMAL(10,2) NOT NULL,
    "currency" TEXT NOT NULL,
    "gateway" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending_organizer',
    "organizerId" TEXT,
    "organizerDecisionAt" TIMESTAMP(3),
    "organizerDecisionById" TEXT,
    "organizerNote" TEXT,
    "adminDecisionAt" TIMESTAMP(3),
    "adminDecisionById" TEXT,
    "adminNote" TEXT,
    "approvedAmount" DECIMAL(10,2),
    "gatewayRefundId" TEXT,
    "gatewayRefundedAmount" DECIMAL(10,2),
    "refundedAt" TIMESTAMP(3),
    "failureReason" TEXT,
    "clawbackAdjustmentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "refund_request_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "refund_request_entityType_entityId_idx" ON "refund_request"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "refund_request_status_idx" ON "refund_request"("status");

-- CreateIndex
CREATE INDEX "refund_request_organizerId_status_idx" ON "refund_request"("organizerId", "status");
