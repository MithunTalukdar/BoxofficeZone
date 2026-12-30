-- DataMigration: backfill Submission.country/city from the related Project
-- for submissions created before these fields were populated at write time.
UPDATE "submission" s
SET "country" = p."country",
    "city" = p."city"
FROM "project" p
WHERE s."projectId" = p.id AND s."country" IS NULL;
