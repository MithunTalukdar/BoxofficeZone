-- AlterTable
ALTER TABLE "ticket_order" ADD COLUMN "razorpayOrderId" TEXT;
ALTER TABLE "ticket_order" ADD COLUMN "razorpayPaymentId" TEXT;

-- AlterTable
ALTER TABLE "membership_subscription" ADD COLUMN "razorpayOrderId" TEXT;
ALTER TABLE "membership_subscription" ADD COLUMN "razorpayPaymentId" TEXT;

-- AlterTable
ALTER TABLE "invite_credit_purchase" ADD COLUMN "razorpayOrderId" TEXT;
ALTER TABLE "invite_credit_purchase" ADD COLUMN "razorpayPaymentId" TEXT;

-- AlterTable
ALTER TABLE "donation" ADD COLUMN "razorpayOrderId" TEXT;
ALTER TABLE "donation" ADD COLUMN "razorpayPaymentId" TEXT;
