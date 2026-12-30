-- Admin-supplied reason shown to the organizer when a festival submission is rejected.
ALTER TABLE "festival" ADD COLUMN "rejectionReason" TEXT;
