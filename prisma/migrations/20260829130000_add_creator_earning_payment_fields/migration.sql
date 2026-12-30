-- AlterTable
ALTER TABLE "creator_earning" ADD COLUMN "paidVia" TEXT NOT NULL DEFAULT 'wallet';
ALTER TABLE "creator_earning" ADD COLUMN "organizerWalletAmount" DECIMAL(10,2) NOT NULL DEFAULT 0;
ALTER TABLE "creator_earning" ADD COLUMN "organizerGatewayAmount" DECIMAL(10,2) NOT NULL DEFAULT 0;
ALTER TABLE "creator_earning" ADD COLUMN "paypalOrderId" TEXT;
ALTER TABLE "creator_earning" ADD COLUMN "paypalCaptureId" TEXT;
ALTER TABLE "creator_earning" ADD COLUMN "razorpayOrderId" TEXT;
ALTER TABLE "creator_earning" ADD COLUMN "razorpayPaymentId" TEXT;
