-- A ticket buyer is frequently a guest with no user account at all
-- (TicketOrder has no user relation, only buyerName/buyerEmail) — requester
-- identity for a guest request comes from the linked entity row instead.
ALTER TABLE "refund_request" ALTER COLUMN "requestedById" DROP NOT NULL;
