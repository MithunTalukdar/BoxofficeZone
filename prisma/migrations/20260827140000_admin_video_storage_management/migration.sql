-- Admin "Video & Storage" console: moderation + storage-accounting fields.

-- Screening playlist admin kill-switch.
ALTER TABLE "screening_playlist" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'active';
ALTER TABLE "screening_playlist" ADD COLUMN "suspendedAt" TIMESTAMP(3);
ALTER TABLE "screening_playlist" ADD COLUMN "suspensionReason" TEXT;

-- Admin-granted streaming plans.
ALTER TABLE "organizer_streaming_plan" ADD COLUMN "grantedByAdminId" TEXT;
ALTER TABLE "organizer_streaming_plan" ADD COLUMN "grantedByAdminName" TEXT;
ALTER TABLE "organizer_streaming_plan" ADD COLUMN "adminNote" TEXT;

-- Cached Vimeo video sizes for creator project storage accounting.
ALTER TABLE "project" ADD COLUMN "trailerSizeMB" DOUBLE PRECISION;
ALTER TABLE "project" ADD COLUMN "mainFileSizeMB" DOUBLE PRECISION;

-- Manual platform-wide Vimeo plan size (capacity denominator fallback).
ALTER TABLE "platform_setting" ADD COLUMN "vimeoPlanStorageGB" INTEGER;
