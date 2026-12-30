-- AddColumn
ALTER TABLE "marketing_booking" ADD COLUMN "requiresUpgrade" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "marketing_booking" ADD COLUMN "upgradeFromTier" TEXT;
ALTER TABLE "marketing_booking" ADD COLUMN "upgradeToTier" TEXT;
ALTER TABLE "marketing_booking" ADD COLUMN "upgradeAddOn" DECIMAL(10,2);
