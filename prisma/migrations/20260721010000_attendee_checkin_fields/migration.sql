-- Manage Attendees: per-order buyer phone, ticket-protection flag, and check-in count.
ALTER TABLE "ticket_order" ADD COLUMN "buyerPhone" TEXT;
ALTER TABLE "ticket_order" ADD COLUMN "ticketProtection" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "ticket_order" ADD COLUMN "checkedInCount" INTEGER NOT NULL DEFAULT 0;
