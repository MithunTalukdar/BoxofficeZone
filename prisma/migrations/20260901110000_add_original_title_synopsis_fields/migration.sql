-- AlterTable
ALTER TABLE "creator_profile" ADD COLUMN     "showTrackRecord" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "project" ADD COLUMN     "hasOriginalSynopsis" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hasOriginalTitle" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "showOriginalSynopsis" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "showOriginalTitle" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "synopsisOriginal" TEXT,
ADD COLUMN     "titleOriginal" TEXT;
