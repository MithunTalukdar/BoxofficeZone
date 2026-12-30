-- DropIndex
DROP INDEX "judging_form_festivalId_key";

-- AlterTable
ALTER TABLE "judge" ADD COLUMN     "canAddNotes" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "canChangeSelectionStatus" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "canChangeSubmissionStatus" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "canDownloadProject" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "canViewProject" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "permissionPreset" TEXT NOT NULL DEFAULT 'Standard Reviewer';

-- AlterTable
ALTER TABLE "judging_form" ADD COLUMN     "isDefaultVariant" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "projectType" DROP DEFAULT;

-- AlterTable
ALTER TABLE "organizer_team_member" ADD COLUMN     "acceptedAt" TIMESTAMP(3),
ADD COLUMN     "userId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "judging_form_festivalId_projectType_key" ON "judging_form"("festivalId", "projectType");

-- AddForeignKey
ALTER TABLE "organizer_team_member" ADD CONSTRAINT "organizer_team_member_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Mark every pre-existing JudgingForm row as its festival's fallback variant,
-- so festivals that had one form before this migration keep working exactly
-- as before (that row now also serves as the isDefaultVariant fallback).
UPDATE "judging_form" SET "isDefaultVariant" = true;
