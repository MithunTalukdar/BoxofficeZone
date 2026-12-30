-- CreateTable
CREATE TABLE "festival_sponsor" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "logo" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "festival_sponsor_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "festival_sponsor" ADD CONSTRAINT "festival_sponsor_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;
