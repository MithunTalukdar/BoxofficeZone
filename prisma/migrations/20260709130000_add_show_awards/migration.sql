-- Adds a per-creator toggle to show/hide the Awards & Prizes section on the public profile.
ALTER TABLE "creator_profile" ADD COLUMN "showAwards" BOOLEAN NOT NULL DEFAULT true;
