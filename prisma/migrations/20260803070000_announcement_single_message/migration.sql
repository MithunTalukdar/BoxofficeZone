-- Collapse title+description into a single short-line "message" field —
-- the ticker only ever renders one line, so a separate title made no sense.
ALTER TABLE "announcement" RENAME COLUMN "description" TO "message";
ALTER TABLE "announcement" DROP COLUMN "title";
