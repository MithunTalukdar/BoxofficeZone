-- AlterTable
ALTER TABLE "festival_invite" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'active',
ADD COLUMN "usedAt" TIMESTAMP(3);
