-- AlterTable: admin-configurable "Protection" add-on rate for tickets and submissions
ALTER TABLE "platform_setting" ADD COLUMN "ticketProtectionPct" DECIMAL(5,2) NOT NULL DEFAULT 5;
ALTER TABLE "platform_setting" ADD COLUMN "submissionProtectionPct" DECIMAL(5,2) NOT NULL DEFAULT 5;
