-- Additive only. Existing session dates, URLs and verification records are retained.
ALTER TABLE "festival" ADD COLUMN "shortDescription" TEXT, ADD COLUMN "promoVideo" TEXT,
  ADD COLUMN "setupRevision" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "festival_event_date" ADD COLUMN "endDate" TIMESTAMP(3);
ALTER TABLE "festival_venue" ADD COLUMN "city" TEXT, ADD COLUMN "region" TEXT,
  ADD COLUMN "country" TEXT, ADD COLUMN "postalCode" TEXT, ADD COLUMN "capacity" INTEGER;
CREATE TABLE "festival_setup_draft" (
  "organizerId" TEXT PRIMARY KEY REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "revision" TEXT NOT NULL,
  "festivalId" TEXT,
  "baseVersion" INTEGER NOT NULL,
  "step" TEXT NOT NULL,
  "fields" JSONB NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
