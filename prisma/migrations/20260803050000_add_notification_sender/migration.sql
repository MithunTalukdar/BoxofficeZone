-- AlterTable
ALTER TABLE "notification" ADD COLUMN "senderId" TEXT;

-- CreateIndex
CREATE INDEX "notification_senderId_idx" ON "notification"("senderId");

-- AddForeignKey
ALTER TABLE "notification" ADD CONSTRAINT "notification_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
