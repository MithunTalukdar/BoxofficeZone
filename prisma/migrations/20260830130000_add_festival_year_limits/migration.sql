-- AlterTable
ALTER TABLE "platform_setting" ADD COLUMN "festivalsPerYearStandard" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "platform_setting" ADD COLUMN "festivalsPerYearPro" INTEGER NOT NULL DEFAULT 3;
ALTER TABLE "platform_setting" ADD COLUMN "festivalsPerYearPremium" INTEGER NOT NULL DEFAULT 0;
