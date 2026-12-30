-- CreateTable
CREATE TABLE "ticket_venue_date" (
    "id" TEXT NOT NULL,
    "ticketTypeId" TEXT NOT NULL,
    "venueId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "time" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ticket_venue_date_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "ticket_venue_date" ADD CONSTRAINT "ticket_venue_date_ticketTypeId_fkey" FOREIGN KEY ("ticketTypeId") REFERENCES "ticket_type"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_venue_date" ADD CONSTRAINT "ticket_venue_date_venueId_fkey" FOREIGN KEY ("venueId") REFERENCES "festival_venue"("id") ON DELETE CASCADE ON UPDATE CASCADE;
