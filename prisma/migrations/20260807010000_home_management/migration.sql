-- CreateTable
CREATE TABLE "home_slot" (
    "id" TEXT NOT NULL,
    "slot" TEXT NOT NULL,
    "festivalId" TEXT,
    "projectId" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "home_slot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "home_spotlight" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "mediaType" TEXT NOT NULL DEFAULT 'photo',
    "videoUrl" TEXT,
    "photoUrl" TEXT,
    "descriptionOverride" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "home_spotlight_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "home_slot_slot_festivalId_key" ON "home_slot"("slot", "festivalId");

-- CreateIndex
CREATE UNIQUE INDEX "home_slot_slot_projectId_key" ON "home_slot"("slot", "projectId");

-- AddForeignKey
ALTER TABLE "home_slot" ADD CONSTRAINT "home_slot_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "home_slot" ADD CONSTRAINT "home_slot_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "home_spotlight" ADD CONSTRAINT "home_spotlight_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;
