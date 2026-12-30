-- AlterTable: payment-processor cost passed through to organizers
ALTER TABLE "platform_setting" ADD COLUMN "paymentProcessingPct" DECIMAL(5,2) NOT NULL DEFAULT 3;
ALTER TABLE "platform_setting" ADD COLUMN "paymentProcessingFlat" DECIMAL(10,2) NOT NULL DEFAULT 0.30;
