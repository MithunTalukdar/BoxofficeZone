-- AlterTable
ALTER TABLE "festival" ADD COLUMN     "isOnHome" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isOnSponsoredGrid" BOOLEAN NOT NULL DEFAULT false;
