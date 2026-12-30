-- Split the single shared "membership" column into independent creator and
-- organizer plans, so upgrading one role's plan no longer affects the other.
ALTER TABLE "user" ADD COLUMN "creatorMembership" TEXT NOT NULL DEFAULT 'free';
ALTER TABLE "user" ADD COLUMN "organizerMembership" TEXT NOT NULL DEFAULT 'free';

-- Backfill: existing accounts keep their current plan under both roles so
-- behavior doesn't change for anyone until they upgrade/downgrade one side.
UPDATE "user" SET "creatorMembership" = "membership", "organizerMembership" = "membership";

ALTER TABLE "user" DROP COLUMN "membership";
