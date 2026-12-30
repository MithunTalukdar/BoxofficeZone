-- CreateTable
CREATE TABLE "festival_venue_verification" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "venueNameAddress" TEXT NOT NULL,
    "contactInfo" TEXT NOT NULL,
    "pastEventHistory" TEXT,
    "websiteOrSocial" TEXT,
    "proofDocUrl" TEXT NOT NULL,
    "proofDocFilename" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNote" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "festival_venue_verification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "festival_venue_verification_festivalId_key" ON "festival_venue_verification"("festivalId");

-- AddForeignKey
ALTER TABLE "festival_venue_verification" ADD CONSTRAINT "festival_venue_verification_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;
