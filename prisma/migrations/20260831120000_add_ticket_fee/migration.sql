-- AlterTable: BoxOfficeZone ticket fee defaults by organizer plan
ALTER TABLE "platform_setting" ADD COLUMN "ticketFeeProPct" DECIMAL(5,2) NOT NULL DEFAULT 7;
ALTER TABLE "platform_setting" ADD COLUMN "ticketFeePremiumPct" DECIMAL(5,2) NOT NULL DEFAULT 5;

-- AlterTable: per-organizer override of the ticket fee %
ALTER TABLE "user" ADD COLUMN "organizerTicketFeePct" DECIMAL(5,2);

-- AlterTable: per-order BoxOfficeZone fee snapshot
ALTER TABLE "ticket_order" ADD COLUMN "platformFeePct" DECIMAL(5,2) NOT NULL DEFAULT 0;
ALTER TABLE "ticket_order" ADD COLUMN "platformFeeAmount" DECIMAL(10,2) NOT NULL DEFAULT 0;
ALTER TABLE "ticket_order" ADD COLUMN "organizerNet" DECIMAL(10,2) NOT NULL DEFAULT 0;
ALTER TABLE "ticket_order" ADD COLUMN "feePassedToBuyer" BOOLEAN NOT NULL DEFAULT false;

-- Backfill existing orders: no fee was ever charged historically, organizer net = full total
UPDATE "ticket_order" SET "organizerNet" = "total";
