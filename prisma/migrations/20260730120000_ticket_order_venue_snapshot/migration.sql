-- AlterTable
ALTER TABLE "ticket_order" ADD COLUMN     "venueId" TEXT,
ADD COLUMN     "eventDate" TEXT,
ADD COLUMN     "eventTime" TEXT;

-- AddForeignKey
ALTER TABLE "ticket_order" ADD CONSTRAINT "ticket_order_venueId_fkey" FOREIGN KEY ("venueId") REFERENCES "festival_venue"("id") ON DELETE SET NULL ON UPDATE CASCADE;
