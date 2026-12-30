-- Admin panel: platform-admin flag + account suspension on users, and
-- festival approval/suspension/commission-override fields for admin review.
ALTER TABLE "user" ADD COLUMN "isAdmin" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "user" ADD COLUMN "suspended" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "festival" ADD COLUMN "approvalStatus" TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE "festival" ADD COLUMN "suspended" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "festival" ADD COLUMN "commissionRate" DECIMAL(5,2);

-- Backfill: festivals already live publicly before this feature existed
-- shouldn't retroactively require admin approval to keep being visible.
UPDATE "festival" SET "approvalStatus" = 'approved' WHERE "visibility" IN ('public', 'unlisted', 'creator');
