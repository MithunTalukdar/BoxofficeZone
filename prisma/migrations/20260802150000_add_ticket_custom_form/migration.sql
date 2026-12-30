-- AlterTable
ALTER TABLE "ticket_type" ADD COLUMN "checkoutFormConfig" JSONB;

-- AlterTable
ALTER TABLE "ticket_order" ADD COLUMN "customAnswers" JSONB;
