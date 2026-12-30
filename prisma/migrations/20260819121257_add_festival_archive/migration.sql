-- CreateTable
CREATE TABLE "festival_archive" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "organizerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "editionLabel" TEXT,
    "totalSubmissions" INTEGER NOT NULL DEFAULT 0,
    "totalSelected" INTEGER NOT NULL DEFAULT 0,
    "totalSubmissionRevenue" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "totalTicketOrders" INTEGER NOT NULL DEFAULT 0,
    "totalTicketsSold" INTEGER NOT NULL DEFAULT 0,
    "totalTicketRevenue" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "totalDonationCount" INTEGER NOT NULL DEFAULT 0,
    "totalDonationAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "totalJudges" INTEGER NOT NULL DEFAULT 0,
    "totalReviews" INTEGER NOT NULL DEFAULT 0,
    "totalFavorites" INTEGER NOT NULL DEFAULT 0,
    "totalScreeningVideos" INTEGER NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "backupFilename" TEXT NOT NULL,
    "backupSizeBytes" INTEGER NOT NULL DEFAULT 0,
    "festivalStartedAt" TIMESTAMP(3),
    "festivalEndedAt" TIMESTAMP(3),
    "archivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "festival_archive_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "festival_archive_organizerId_idx" ON "festival_archive"("organizerId");

-- AddForeignKey
ALTER TABLE "festival_archive" ADD CONSTRAINT "festival_archive_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "festival_archive" ADD CONSTRAINT "festival_archive_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
