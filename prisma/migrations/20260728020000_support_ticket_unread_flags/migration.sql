-- AlterTable
ALTER TABLE "support_ticket" ADD COLUMN     "unreadForAdmin" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "unreadForRequester" BOOLEAN NOT NULL DEFAULT false;

