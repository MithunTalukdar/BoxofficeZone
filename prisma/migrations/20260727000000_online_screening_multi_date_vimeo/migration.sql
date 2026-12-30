-- Manage Online Screening: switch from a single assigned date + raw video
-- blob to (a) Vimeo-hosted uploads and (b) multi-date scheduling, where a
-- video can be assigned to several online event window dates and each is
-- sent independently.

ALTER TABLE "online_screening_video" DROP CONSTRAINT IF EXISTS "online_screening_video_eventDateId_fkey";

ALTER TABLE "online_screening_video" DROP COLUMN IF EXISTS "videoData";
ALTER TABLE "online_screening_video" DROP COLUMN IF EXISTS "eventDateId";
ALTER TABLE "online_screening_video" DROP COLUMN IF EXISTS "scheduledAt";
ALTER TABLE "online_screening_video" DROP COLUMN IF EXISTS "status";
ALTER TABLE "online_screening_video" DROP COLUMN IF EXISTS "sentAt";

ALTER TABLE "online_screening_video" ADD COLUMN "vimeoUri" TEXT;
ALTER TABLE "online_screening_video" ADD COLUMN "vimeoLink" TEXT;
ALTER TABLE "online_screening_video" ADD COLUMN "uploadStatus" TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE "online_screening_video" ADD COLUMN "uploadError" TEXT;

CREATE TABLE "online_screening_schedule" (
    "id" TEXT NOT NULL,
    "videoId" TEXT NOT NULL,
    "eventDateId" TEXT NOT NULL,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Scheduled',
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "online_screening_schedule_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "online_screening_schedule_videoId_eventDateId_key" ON "online_screening_schedule"("videoId", "eventDateId");

ALTER TABLE "online_screening_schedule" ADD CONSTRAINT "online_screening_schedule_videoId_fkey" FOREIGN KEY ("videoId") REFERENCES "online_screening_video"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "online_screening_schedule" ADD CONSTRAINT "online_screening_schedule_eventDateId_fkey" FOREIGN KEY ("eventDateId") REFERENCES "festival_event_date"("id") ON DELETE CASCADE ON UPDATE CASCADE;
