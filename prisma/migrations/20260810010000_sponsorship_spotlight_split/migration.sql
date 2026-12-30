-- Festival: add spotlight scheduling fields (separate from the existing
-- permanent isSponsored / isOnSponsoredGrid sponsor flags).
ALTER TABLE "festival" ADD COLUMN "spotlightFrom" TIMESTAMP(3);
ALTER TABLE "festival" ADD COLUMN "spotlightUntil" TIMESTAMP(3);
ALTER TABLE "festival" ADD COLUMN "spotlightOrder" INTEGER NOT NULL DEFAULT 0;

-- Project: the old sponsoredFrom/sponsoredUntil window conflated "sponsor"
-- with "shown at top of page" — rename it (preserving data) to become the
-- spotlight schedule, and add a separate permanent isSponsor flag.
ALTER TABLE "project" RENAME COLUMN "sponsoredFrom" TO "spotlightFrom";
ALTER TABLE "project" RENAME COLUMN "sponsoredUntil" TO "spotlightUntil";
ALTER TABLE "project" ADD COLUMN "isSponsor" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "project" ADD COLUMN "spotlightOrder" INTEGER NOT NULL DEFAULT 0;

-- Backfill: any project whose old sponsorship window was currently active
-- becomes a permanent sponsor so it doesn't silently drop out of the grid.
UPDATE "project" SET "isSponsor" = true WHERE "spotlightUntil" IS NOT NULL AND "spotlightUntil" >= NOW();
