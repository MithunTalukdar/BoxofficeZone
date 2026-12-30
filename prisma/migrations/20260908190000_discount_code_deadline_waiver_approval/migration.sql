-- A Deadline Waiver code (isDeadlineWaiver = true) now requires admin
-- approval before it can be redeemed: the organizer's requested extension
-- is snapshotted into requestedExtendDays, and the code sits at
-- status = 'pending_admin' (unusable — isDiscountCodeUsable requires
-- status = 'active') until an admin reviews it and sets the real,
-- possibly-adjusted `extendDays`, or rejects it. Existing rows are
-- unaffected (all pre-existing codes keep their current status; only new
-- deadline-waiver codes go through this gate going forward).

ALTER TABLE "discount_code" ADD COLUMN "requestedExtendDays" INTEGER;
ALTER TABLE "discount_code" ADD COLUMN "adminDecisionAt" TIMESTAMP(3);
ALTER TABLE "discount_code" ADD COLUMN "adminDecisionById" TEXT;
ALTER TABLE "discount_code" ADD COLUMN "adminNote" TEXT;
