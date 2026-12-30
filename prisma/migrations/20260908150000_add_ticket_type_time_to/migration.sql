-- Adds an end time to TicketType so a ticket type with no venue/date rows
-- of its own (e.g. an online event) can carry a from/to time range, the
-- same way TicketVenueDate.timeTo already does for venue-scoped slots.
ALTER TABLE "ticket_type" ADD COLUMN "timeTo" TEXT;
