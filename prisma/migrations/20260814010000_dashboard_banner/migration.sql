-- CreateTable
CREATE TABLE "dashboard_banner" (
    "id" TEXT NOT NULL,
    "dashboard" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "projectId" TEXT,
    "festivalId" TEXT,
    "imageOverride" TEXT,
    "badgeText" TEXT NOT NULL DEFAULT 'Featured Promotion',
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "metaText" TEXT,
    "metaHighlight" TEXT,
    "ctaText" TEXT NOT NULL DEFAULT 'Learn More',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "startAt" TIMESTAMP(3),
    "endAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "dashboard_banner_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "dashboard_banner_dashboard_idx" ON "dashboard_banner"("dashboard");

-- AddForeignKey
ALTER TABLE "dashboard_banner" ADD CONSTRAINT "dashboard_banner_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dashboard_banner" ADD CONSTRAINT "dashboard_banner_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;
