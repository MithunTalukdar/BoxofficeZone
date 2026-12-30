-- AlterTable
ALTER TABLE "ticket_type" ADD COLUMN     "archived" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "ticket_venue_date" ADD COLUMN     "timeTo" TEXT;

-- AlterTable
ALTER TABLE "ticket_order" ADD COLUMN     "eventTimeTo" TEXT;
