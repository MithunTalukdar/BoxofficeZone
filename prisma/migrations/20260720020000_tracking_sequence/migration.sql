-- Replace the free-text "Tracking ID" (analytics-style) field with a proper
-- per-festival tracking sequence: a customizable prefix + starting number
-- used to label submission tracking numbers (e.g. "NFF1000").
ALTER TABLE "festival" ADD COLUMN "trackingPrefix" TEXT;
ALTER TABLE "festival" ADD COLUMN "trackingStartNumber" INTEGER DEFAULT 1;
ALTER TABLE "festival" DROP COLUMN "trackingId";
