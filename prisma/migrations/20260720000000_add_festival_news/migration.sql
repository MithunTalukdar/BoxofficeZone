-- CreateTable
CREATE TABLE "festival_news" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "newsName" TEXT NOT NULL,
    "publisherName" TEXT,
    "thumbnailUrl" TEXT,
    "newsUrl" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "festival_news_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "festival_news" ADD CONSTRAINT "festival_news_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;
