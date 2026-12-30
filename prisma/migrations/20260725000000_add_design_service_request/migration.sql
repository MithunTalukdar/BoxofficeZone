-- Design Services: "Get a Quote" / "Request a Custom Brief" submissions from
-- the organizer and creator dashboards, reviewed by admins.
CREATE TABLE "design_service_request" (
    "id" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "serviceTitle" TEXT NOT NULL,
    "designName" TEXT,
    "description" TEXT NOT NULL,
    "referenceImage" TEXT,
    "requesterId" TEXT NOT NULL,
    "requesterRole" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'New',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "design_service_request_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "design_service_request" ADD CONSTRAINT "design_service_request_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
