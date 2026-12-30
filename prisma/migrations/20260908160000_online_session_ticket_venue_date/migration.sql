-- Corrects the previous migration's approach: an online event's ticket
-- sessions are picked from the festival's own Event Date & Timing list (the
-- same one physical venues get assigned to), stored as a venue-less
-- TicketVenueDate row, not a bare date/time pair on TicketType. Drop the
-- now-unused TicketType.timeTo column (confirmed unused in production) and
-- make TicketVenueDate.venueId nullable for that venue-less case.
ALTER TABLE "ticket_type" DROP COLUMN "timeTo";
ALTER TABLE "ticket_venue_date" ALTER COLUMN "venueId" DROP NOT NULL;
