-- AddColumn
ALTER TABLE "festival" ADD COLUMN "externalStreamLinks" JSONB NOT NULL DEFAULT '[]';

-- Backfill: wrap any existing single link as one entry that applies to every date
UPDATE "festival"
SET "externalStreamLinks" = jsonb_build_array(jsonb_build_object('url', "externalStreamUrl", 'dateIndexes', '[]'::jsonb))
WHERE "externalStreamUrl" IS NOT NULL AND "externalStreamUrl" != '';

-- DropColumn
ALTER TABLE "festival" DROP COLUMN "externalStreamUrl";
