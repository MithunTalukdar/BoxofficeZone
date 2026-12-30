-- AlterTable
-- Only changes the column default for future rows — existing profiles keep
-- whatever profileVisibility they already have.
ALTER TABLE "creator_profile" ALTER COLUMN "profileVisibility" SET DEFAULT 'private';
