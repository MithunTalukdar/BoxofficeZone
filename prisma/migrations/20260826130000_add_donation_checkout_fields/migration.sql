-- AlterTable
ALTER TABLE "donation" ADD COLUMN "donorId" TEXT;
ALTER TABLE "donation" ADD COLUMN "paidVia" TEXT NOT NULL DEFAULT 'razorpay';
ALTER TABLE "donation" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'Received';
ALTER TABLE "donation" ADD COLUMN "paypalOrderId" TEXT;
ALTER TABLE "donation" ADD COLUMN "paypalCaptureId" TEXT;

-- AddForeignKey
ALTER TABLE "donation" ADD CONSTRAINT "donation_donorId_fkey" FOREIGN KEY ("donorId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
