-- AlterTable: independent on/off toggle for the on-demand payout fee, separate from paymentProcessingEnabled
ALTER TABLE "platform_setting" ADD COLUMN "onDemandPayoutEnabled" BOOLEAN NOT NULL DEFAULT true;
