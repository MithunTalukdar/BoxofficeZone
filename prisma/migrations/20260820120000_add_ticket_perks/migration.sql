-- AlterTable
ALTER TABLE "ticket_type" ADD COLUMN     "perks" TEXT[] DEFAULT ARRAY[]::TEXT[];
