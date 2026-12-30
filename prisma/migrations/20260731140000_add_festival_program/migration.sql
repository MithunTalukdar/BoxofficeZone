-- CreateTable
CREATE TABLE "festival_program" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "fileName" TEXT,
    "fileUrl" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "festival_program_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "festival_program" ADD CONSTRAINT "festival_program_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;
