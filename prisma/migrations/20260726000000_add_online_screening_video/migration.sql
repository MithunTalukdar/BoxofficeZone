-- Manage Online Screening: organizer-uploaded videos, named and scheduled
-- against the festival's online event window dates, auto-published when the
-- scheduled time arrives.
CREATE TABLE "online_screening_video" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "videoData" TEXT NOT NULL,
    "fileSizeMB" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "eventDateId" TEXT,
    "scheduledAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'Scheduled',
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "online_screening_video_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "online_screening_video" ADD CONSTRAINT "online_screening_video_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "online_screening_video" ADD CONSTRAINT "online_screening_video_eventDateId_fkey" FOREIGN KEY ("eventDateId") REFERENCES "festival_event_date"("id") ON DELETE SET NULL ON UPDATE CASCADE;
