-- AlterTable: add nullable columns first so existing rows aren't blocked
ALTER TABLE "ticket_order" ADD COLUMN "bookingRef" TEXT;
ALTER TABLE "ticket_order" ADD COLUMN "discountCode" TEXT;

-- Backfill existing (seed/demo) rows with a synthetic unique booking ref derived from their id
UPDATE "ticket_order" SET "bookingRef" = 'BZLEGACY' || substr(id, 1, 10) WHERE "bookingRef" IS NULL;

-- Now enforce NOT NULL + uniqueness
ALTER TABLE "ticket_order" ALTER COLUMN "bookingRef" SET NOT NULL;
CREATE UNIQUE INDEX "ticket_order_bookingRef_key" ON "ticket_order"("bookingRef");
