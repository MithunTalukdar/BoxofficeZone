-- AddColumn
ALTER TABLE "festival_venue_verification" ADD COLUMN "proofDocs" JSONB NOT NULL DEFAULT '[]';

-- Backfill existing single-document rows into the new array column
UPDATE "festival_venue_verification"
SET "proofDocs" = jsonb_build_array(jsonb_build_object('url', "proofDocUrl", 'filename', "proofDocFilename"));

-- DropColumn
ALTER TABLE "festival_venue_verification" DROP COLUMN "proofDocUrl";
ALTER TABLE "festival_venue_verification" DROP COLUMN "proofDocFilename";
