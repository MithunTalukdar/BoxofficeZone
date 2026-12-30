ALTER TABLE "submission_payment_batch"
  ADD COLUMN "expectedTotal" DECIMAL(15,2),
  ADD COLUMN "upgradeTier" TEXT,
  ADD COLUMN "upgradeClaimed" BOOLEAN NOT NULL DEFAULT false;
