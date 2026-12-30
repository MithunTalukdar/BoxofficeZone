-- Tracks whether an admin has manually pinned a festival's badge, as opposed
-- to it being auto-derived from openDate/submissionCloseDate.
ALTER TABLE "festival" ADD COLUMN "badgeIsManual" BOOLEAN NOT NULL DEFAULT false;
