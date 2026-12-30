-- Prevents a duplicate RefundRequest for the same underlying entity while
-- one is already in flight. Without this, two near-simultaneous requests
-- (e.g. a creator and an organizer both filing a withdrawal for the same
-- submission, or a double-click on an admin refund button) can each create
-- a separate row that independently triggers a real gateway refund for the
-- same order/submission/donation/booking/subscription. "failed" is included
-- so a stuck request must be retried through its own row (see
-- claimRefundRequest in src/lib/server/refund-gateway.ts) rather than
-- papered over by creating a brand-new one.
--
-- This is a partial/filtered index, which Prisma's schema DSL can't express
-- (no @@unique(..., where:) syntax) — it exists only here, not in
-- schema.prisma. A future `prisma migrate dev` run will not know about it
-- from the schema alone; don't let migrate reset/diff drop it.
CREATE UNIQUE INDEX "refund_request_entity_in_flight_key" ON "refund_request"("entityType", "entityId")
  WHERE "status" IN ('pending_organizer', 'pending_admin', 'processing', 'failed');
