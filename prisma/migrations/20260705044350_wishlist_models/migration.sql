-- CreateTable
CREATE TABLE "creator_favorite" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "creator_favorite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "custom_list" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "custom_list_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "custom_list_festival" (
    "id" TEXT NOT NULL,
    "listId" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "custom_list_festival_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "creator_favorite_creatorId_festivalId_key" ON "creator_favorite"("creatorId", "festivalId");

-- CreateIndex
CREATE UNIQUE INDEX "custom_list_festival_listId_festivalId_key" ON "custom_list_festival"("listId", "festivalId");

-- AddForeignKey
ALTER TABLE "creator_favorite" ADD CONSTRAINT "creator_favorite_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_favorite" ADD CONSTRAINT "creator_favorite_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "custom_list" ADD CONSTRAINT "custom_list_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "custom_list_festival" ADD CONSTRAINT "custom_list_festival_listId_fkey" FOREIGN KEY ("listId") REFERENCES "custom_list"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "custom_list_festival" ADD CONSTRAINT "custom_list_festival_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;
