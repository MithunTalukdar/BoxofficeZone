-- CreateTable
CREATE TABLE "festival_award" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "icon" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "festival_award_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "festival_award" ADD CONSTRAINT "festival_award_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;
