-- AlterTable: master on/off switch for the payment-processing pass-through fee
ALTER TABLE "platform_setting" ADD COLUMN "paymentProcessingEnabled" BOOLEAN NOT NULL DEFAULT true;
