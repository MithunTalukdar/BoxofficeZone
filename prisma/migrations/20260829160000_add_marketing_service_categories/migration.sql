-- CreateTable
CREATE TABLE "marketing_service_category" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "iconName" TEXT NOT NULL DEFAULT 'Megaphone',
    "color" TEXT NOT NULL DEFAULT '#0177cf',
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "marketing_service_category_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "marketing_service_category_key_key" ON "marketing_service_category"("key");

-- AlterTable
ALTER TABLE "marketing_service" ADD COLUMN "iconName" TEXT;
ALTER TABLE "marketing_service" ADD COLUMN "logoUrl" TEXT;

-- Seed the previously-hardcoded categories as normal editable rows.
INSERT INTO "marketing_service_category" ("id", "key", "label", "description", "iconName", "color", "order", "createdAt", "updatedAt") VALUES
    ('mktcat_website', 'website', 'Website Marketing', 'High-visibility placements on BoxOfficeZone', 'Globe', '#10b981', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('mktcat_email',   'email',   'Email Marketing',   'Reach your audience directly in their inbox',  'Mail',  '#0177cf', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('mktcat_social',  'social',  'Social Marketing',  'Campaigns across Instagram, X & Facebook',     'Share2', '#a855f7', 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;

-- Safety net: any other category key already present on a service.
INSERT INTO "marketing_service_category" ("id", "key", "label", "description", "iconName", "color", "order", "createdAt", "updatedAt")
SELECT 'mktcat_' || md5(d.category), d.category, INITCAP(d.category), '', 'Megaphone', '#0177cf', 9, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM (SELECT DISTINCT "category" FROM "marketing_service") d
ON CONFLICT ("key") DO NOTHING;
