-- AlterTable
ALTER TABLE "ticket_order" ADD COLUMN "paidVia" TEXT NOT NULL DEFAULT 'razorpay';
ALTER TABLE "ticket_order" ADD COLUMN "paypalOrderId" TEXT;
ALTER TABLE "ticket_order" ADD COLUMN "paypalCaptureId" TEXT;

-- AlterTable
ALTER TABLE "membership_subscription" ADD COLUMN "paypalOrderId" TEXT;
ALTER TABLE "membership_subscription" ADD COLUMN "paypalCaptureId" TEXT;

-- AlterTable
ALTER TABLE "invite_credit_purchase" ADD COLUMN "paypalOrderId" TEXT;
ALTER TABLE "invite_credit_purchase" ADD COLUMN "paypalCaptureId" TEXT;
