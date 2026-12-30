-- AlterTable
ALTER TABLE "festival" ADD COLUMN     "externalStreamUrl" TEXT,
ADD COLUMN     "streamingPlatform" TEXT NOT NULL DEFAULT 'builtin';

-- CreateTable
CREATE TABLE "organizer_streaming_plan" (
    "id" TEXT NOT NULL,
    "organizerId" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "storageGB" INTEGER NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "paidVia" TEXT NOT NULL,
    "purchasedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organizer_streaming_plan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "organizer_streaming_plan_organizerId_key" ON "organizer_streaming_plan"("organizerId");

-- AddForeignKey
ALTER TABLE "organizer_streaming_plan" ADD CONSTRAINT "organizer_streaming_plan_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
