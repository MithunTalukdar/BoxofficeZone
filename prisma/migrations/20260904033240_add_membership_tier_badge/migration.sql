-- CreateTable
CREATE TABLE "membership_tier_badge" (
    "id" TEXT NOT NULL,
    "tier" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "iconKey" TEXT NOT NULL,
    "accentColor" TEXT NOT NULL,
    "badgeImageUrl" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "membership_tier_badge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "membership_tier_badge_tier_key" ON "membership_tier_badge"("tier");

