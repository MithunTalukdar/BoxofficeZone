-- Box Office: lets organizers record walk-in ticket sales (cash / online /
-- free) directly, distinct from the buyer-facing checkout flow.
ALTER TABLE "ticket_order" ADD COLUMN "source" TEXT NOT NULL DEFAULT 'checkout';
ALTER TABLE "ticket_order" ADD COLUMN "paymentMethod" TEXT;
