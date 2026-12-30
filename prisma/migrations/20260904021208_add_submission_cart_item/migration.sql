-- CreateTable
CREATE TABLE "submission_cart_item" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "festivalName" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "projectTitle" TEXT NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastReminderAt" TIMESTAMP(3),
    "reminderCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "submission_cart_item_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "submission_cart_item_lastReminderAt_idx" ON "submission_cart_item"("lastReminderAt");

-- CreateIndex
CREATE UNIQUE INDEX "submission_cart_item_creatorId_festivalId_projectId_key" ON "submission_cart_item"("creatorId", "festivalId", "projectId");

-- AddForeignKey
ALTER TABLE "submission_cart_item" ADD CONSTRAINT "submission_cart_item_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submission_cart_item" ADD CONSTRAINT "submission_cart_item_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;

