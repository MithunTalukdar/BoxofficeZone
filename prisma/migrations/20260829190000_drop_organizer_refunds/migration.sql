-- Reverts 20260829180000_add_organizer_refunds — the Refunds page is now
-- read-only, derived from existing refunded transactions, so this table is
-- no longer used.
DROP TABLE IF EXISTS "organizer_refund";
