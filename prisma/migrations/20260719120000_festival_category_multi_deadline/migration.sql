-- DropForeignKey
ALTER TABLE "festival_category" DROP CONSTRAINT "festival_category_deadlineId_fkey";

-- AlterTable
ALTER TABLE "festival_category"
  ADD COLUMN "deadlineIds" TEXT[] NOT NULL DEFAULT '{}';

-- Migrate existing single deadline references into the new array column.
UPDATE "festival_category"
SET "deadlineIds" = ARRAY["deadlineId"]
WHERE "deadlineId" IS NOT NULL;

ALTER TABLE "festival_category" DROP COLUMN "deadlineId";
