-- AlterTable: BoxOfficeZone submission fee defaults by organizer plan
ALTER TABLE "platform_setting" ADD COLUMN "submissionFeeProPct" DECIMAL(5,2) NOT NULL DEFAULT 12;
ALTER TABLE "platform_setting" ADD COLUMN "submissionFeePremiumPct" DECIMAL(5,2) NOT NULL DEFAULT 10;

-- AlterTable: per-organizer override of the submission fee %
ALTER TABLE "user" ADD COLUMN "organizerSubmissionFeePct" DECIMAL(5,2);

-- AlterTable: per-submission BoxOfficeZone fee snapshot
ALTER TABLE "submission" ADD COLUMN "platformFeePct" DECIMAL(5,2) NOT NULL DEFAULT 0;
ALTER TABLE "submission" ADD COLUMN "platformFeeAmount" DECIMAL(10,2) NOT NULL DEFAULT 0;
ALTER TABLE "submission" ADD COLUMN "organizerNet" DECIMAL(10,2) NOT NULL DEFAULT 0;

-- Backfill: no fee was charged historically, organizer net = full amount paid
UPDATE "submission" SET "organizerNet" = "totalPaid";
