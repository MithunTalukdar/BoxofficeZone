-- AlterTable
ALTER TABLE "festival" ADD COLUMN "eventMode" TEXT NOT NULL DEFAULT 'physical';

-- Backfill existing rows to match their current isOnline value
UPDATE "festival" SET "eventMode" = 'online' WHERE "isOnline" = true;
