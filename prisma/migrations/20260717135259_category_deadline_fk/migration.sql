-- AlterTable
ALTER TABLE "festival_category" DROP COLUMN "deadlineTitle",
ADD COLUMN     "deadlineId" TEXT;

-- AlterTable
ALTER TABLE "festival_deadline" DROP COLUMN "applyTo",
DROP COLUMN "specificCategoryIds";

-- AddForeignKey
ALTER TABLE "festival_category" ADD CONSTRAINT "festival_category_deadlineId_fkey" FOREIGN KEY ("deadlineId") REFERENCES "festival_deadline"("id") ON DELETE SET NULL ON UPDATE CASCADE;

