-- Manage Online Screening: allow a single playlist to be assigned to
-- multiple online event window dates, each sent independently — moves the
-- single eventDateId/scheduledAt/status/sentAt columns off ScreeningPlaylist
-- into a new ScreeningPlaylistSchedule join table. No real (non-test) data
-- exists yet, so the old columns are dropped rather than migrated.

ALTER TABLE "screening_playlist" DROP CONSTRAINT IF EXISTS "screening_playlist_eventDateId_fkey";

ALTER TABLE "screening_playlist" DROP COLUMN IF EXISTS "eventDateId";
ALTER TABLE "screening_playlist" DROP COLUMN IF EXISTS "scheduledAt";
ALTER TABLE "screening_playlist" DROP COLUMN IF EXISTS "status";
ALTER TABLE "screening_playlist" DROP COLUMN IF EXISTS "sentAt";

CREATE TABLE "screening_playlist_schedule" (
    "id" TEXT NOT NULL,
    "playlistId" TEXT NOT NULL,
    "eventDateId" TEXT NOT NULL,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Scheduled',
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "screening_playlist_schedule_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "screening_playlist_schedule_playlistId_eventDateId_key" ON "screening_playlist_schedule"("playlistId", "eventDateId");

ALTER TABLE "screening_playlist_schedule" ADD CONSTRAINT "screening_playlist_schedule_playlistId_fkey" FOREIGN KEY ("playlistId") REFERENCES "screening_playlist"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "screening_playlist_schedule" ADD CONSTRAINT "screening_playlist_schedule_eventDateId_fkey" FOREIGN KEY ("eventDateId") REFERENCES "festival_event_date"("id") ON DELETE CASCADE ON UPDATE CASCADE;
