-- Move Review's fixed sub-rating columns into a flexible JSON map so admins
-- can add/rename/remove rating categories without a schema change.
ALTER TABLE "review" ADD COLUMN "categoryRatings" JSONB NOT NULL DEFAULT '{}';

UPDATE "review" SET "categoryRatings" = jsonb_build_object(
  'quality', quality,
  'value', value,
  'communication', communication,
  'hospitality', hospitality,
  'networking', networking
);

ALTER TABLE "review" DROP COLUMN "quality";
ALTER TABLE "review" DROP COLUMN "value";
ALTER TABLE "review" DROP COLUMN "communication";
ALTER TABLE "review" DROP COLUMN "hospitality";
ALTER TABLE "review" DROP COLUMN "networking";

CREATE TABLE "review_criterion" (
  "id" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "review_criterion_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "review_criterion_key_key" ON "review_criterion"("key");

INSERT INTO "review_criterion" ("id", "key", "label", "sortOrder", "active", "createdAt", "updatedAt") VALUES
  ('seed_quality', 'quality', 'Quality', 0, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('seed_value', 'value', 'Value', 1, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('seed_communication', 'communication', 'Communication', 2, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('seed_hospitality', 'hospitality', 'Hospitality', 3, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('seed_networking', 'networking', 'Networking', 4, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
