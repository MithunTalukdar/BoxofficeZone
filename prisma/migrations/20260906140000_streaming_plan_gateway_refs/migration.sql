-- The streaming-plan checkout now goes through the same Razorpay / PayPal /
-- wallet ("Pay Later") flow as every other paid feature, so the plan row keeps
-- the gateway references its payment was verified against — same columns as
-- invite_credit_purchase.

-- AlterTable
ALTER TABLE "organizer_streaming_plan" ADD COLUMN "paypalOrderId" TEXT;
ALTER TABLE "organizer_streaming_plan" ADD COLUMN "paypalCaptureId" TEXT;
ALTER TABLE "organizer_streaming_plan" ADD COLUMN "razorpayOrderId" TEXT;
ALTER TABLE "organizer_streaming_plan" ADD COLUMN "razorpayPaymentId" TEXT;

-- Rows bought through the old stub checkout were never actually charged: the
-- "direct" path took no payment, recorded no transaction and left the wallet
-- untouched. Leave the value in place rather than guessing which gateway it
-- would have been -- it renders as "Card / Bank" and is the only marker that
-- these predate real payment collection.
