-- AlterTable
ALTER TABLE "festival" ADD COLUMN "ticketReminder1WeekEnabled" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "festival" ADD COLUMN "ticketReminder1DayEnabled" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "festival" ADD COLUMN "ticketPostEventThankYouEnabled" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "ticket_order" ADD COLUMN "reminder1WeekSentAt" TIMESTAMP(3);
ALTER TABLE "ticket_order" ADD COLUMN "reminder1DaySentAt" TIMESTAMP(3);
ALTER TABLE "ticket_order" ADD COLUMN "postEventThankYouSentAt" TIMESTAMP(3);
