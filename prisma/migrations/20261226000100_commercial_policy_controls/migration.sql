-- Additive Super Admin commercial & retention policy controls on platform_setting.
-- Keeps historical defaults intact until a Super Admin explicitly edits them.
ALTER TABLE "platform_setting"
  ADD COLUMN IF NOT EXISTS "ticketNonProtectedWindowHours" INTEGER NOT NULL DEFAULT 24,
  ADD COLUMN IF NOT EXISTS "ticketProtectedWindowDaysBeforeEvent" INTEGER NOT NULL DEFAULT 7,
  ADD COLUMN IF NOT EXISTS "ticketNonProtectedProcessingFeePct" DECIMAL(5,2) NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS "accountDeletionGraceDays" INTEGER NOT NULL DEFAULT 7;
