-- AlterTable
ALTER TABLE "marketing_booking" ADD COLUMN "paidVia" TEXT NOT NULL DEFAULT 'wallet';
ALTER TABLE "marketing_booking" ADD COLUMN "walletAmount" DECIMAL(10,2) NOT NULL DEFAULT 0;
ALTER TABLE "marketing_booking" ADD COLUMN "gatewayAmount" DECIMAL(10,2) NOT NULL DEFAULT 0;
ALTER TABLE "marketing_booking" ADD COLUMN "paypalOrderId" TEXT;
ALTER TABLE "marketing_booking" ADD COLUMN "paypalCaptureId" TEXT;
ALTER TABLE "marketing_booking" ADD COLUMN "razorpayOrderId" TEXT;
ALTER TABLE "marketing_booking" ADD COLUMN "razorpayPaymentId" TEXT;
