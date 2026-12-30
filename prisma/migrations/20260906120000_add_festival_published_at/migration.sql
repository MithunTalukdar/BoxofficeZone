-- The per-year festival-creation cap now counts *published* editions rather
-- than created rows and archive events. "Published" means the organizer set
-- visibility to public, unlisted or creator — draft and private are free.
-- See src/lib/server/festival-limits.ts.

-- AlterTable
ALTER TABLE "festival" ADD COLUMN "publishedAt" TIMESTAMP(3);
ALTER TABLE "festival_archive" ADD COLUMN "publishedAt" TIMESTAMP(3);

-- Backfill: any live festival already sitting at a published visibility is
-- treated as having gone live when its row was created. Rows still in draft or
-- private stay null and no longer occupy a slot.
UPDATE "festival"
   SET "publishedAt" = "createdAt"
 WHERE "visibility" IN ('public', 'unlisted', 'creator');

-- Backfill: every archived edition was a live edition under the old rules, and
-- the old counter keyed off archivedAt — reuse it so existing organizers'
-- current-year totals do not shift when this migration lands.
UPDATE "festival_archive"
   SET "publishedAt" = "archivedAt";

-- Counting query is (organizerId, publishedAt) on both tables.
CREATE INDEX "festival_organizerId_publishedAt_idx" ON "festival" ("organizerId", "publishedAt");
CREATE INDEX "festival_archive_organizerId_publishedAt_idx" ON "festival_archive" ("organizerId", "publishedAt");
