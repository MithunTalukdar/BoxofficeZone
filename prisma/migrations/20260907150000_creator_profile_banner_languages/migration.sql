-- Completes a shipped-but-unwired EditProfilePanel feature ("Other
-- Language(s) Known", up to a few shown in the profile banner) — the UI,
-- state, and save payload already existed, but had no column to land in.
ALTER TABLE "creator_profile" ADD COLUMN     "languages" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "showLanguagesOnBanner" BOOLEAN NOT NULL DEFAULT true;
