-- AlterTable
ALTER TABLE "creator_earning" ADD COLUMN     "payoutRequestId" TEXT;

-- AddForeignKey
ALTER TABLE "creator_earning" ADD CONSTRAINT "creator_earning_payoutRequestId_fkey" FOREIGN KEY ("payoutRequestId") REFERENCES "creator_payout_request"("id") ON DELETE SET NULL ON UPDATE CASCADE;

