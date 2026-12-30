-- CreateTable
CREATE TABLE "category_landing_page" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "heroLabel" TEXT NOT NULL,
    "heroTitleLine1" TEXT NOT NULL,
    "heroTitleLine2" TEXT NOT NULL,
    "heroSubtitle" TEXT NOT NULL,
    "heroImage" TEXT,
    "heroVideo" TEXT,
    "aboutHeading" TEXT NOT NULL,
    "aboutBody" TEXT NOT NULL,
    "benefits" JSONB NOT NULL,
    "howItWorksHeading" TEXT NOT NULL,
    "steps" JSONB NOT NULL,
    "ctaHeading" TEXT NOT NULL,
    "ctaSubtitle" TEXT NOT NULL,
    "ctaButtonText" TEXT NOT NULL,
    "ctaButtonLink" TEXT NOT NULL,
    "ctaSecondaryText" TEXT NOT NULL,
    "ctaSecondaryLink" TEXT NOT NULL,
    "eventTypeFilter" TEXT,
    "onlineOnly" BOOLEAN NOT NULL DEFAULT false,
    "translations" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "category_landing_page_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "category_landing_page_slug_key" ON "category_landing_page"("slug");
