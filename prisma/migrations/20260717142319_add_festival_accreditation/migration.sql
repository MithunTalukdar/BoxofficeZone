-- CreateTable
CREATE TABLE "festival_accreditation" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT,
    "subtitle" TEXT,
    "logo" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "festival_accreditation_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "festival_accreditation" ADD CONSTRAINT "festival_accreditation_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;
