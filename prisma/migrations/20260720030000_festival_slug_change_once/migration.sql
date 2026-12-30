-- Tracks whether the organizer has already used their one free self-service
-- URL change. Once used, further changes must go through a request instead.
ALTER TABLE "festival" ADD COLUMN "slugChangedOnce" BOOLEAN NOT NULL DEFAULT false;
