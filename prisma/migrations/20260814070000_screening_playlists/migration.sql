-- Manage Online Screening: replace the single-video-per-date model with a
-- Vimeo-hosted playlist model. Each playlist is assigned to one online
-- event window date and holds an ordered sequence of videos, so the
-- watch page can auto-advance through them behind a single URL. The
-- feature has no real (non-test) data yet, so the old tables are dropped
-- rather than migrated.

DROP TABLE IF EXISTS "online_screening_schedule";
DROP TABLE IF EXISTS "online_screening_video";

CREATE TABLE "screening_playlist" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "eventDateId" TEXT NOT NULL,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Scheduled',
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "screening_playlist_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "screening_playlist_item" (
    "id" TEXT NOT NULL,
    "playlistId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "fileSizeMB" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "vimeoUri" TEXT,
    "vimeoLink" TEXT,
    "uploadStatus" TEXT NOT NULL DEFAULT 'pending',
    "uploadError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "screening_playlist_item_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "screening_playlist" ADD CONSTRAINT "screening_playlist_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "screening_playlist" ADD CONSTRAINT "screening_playlist_eventDateId_fkey" FOREIGN KEY ("eventDateId") REFERENCES "festival_event_date"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "screening_playlist_item" ADD CONSTRAINT "screening_playlist_item_playlistId_fkey" FOREIGN KEY ("playlistId") REFERENCES "screening_playlist"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE INDEX "screening_playlist_festivalId_idx" ON "screening_playlist"("festivalId");
CREATE INDEX "screening_playlist_item_playlistId_idx" ON "screening_playlist_item"("playlistId");
