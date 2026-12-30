# Module: Download Requests

## Purpose
Creators can request screener/project file downloads from organizers who have access to their submitted material. Organizers approve or deny these requests.

## Frontend
- Creator dashboard → Download Requests panel (view sent requests and their status)
- Organizer dashboard → (request approvals would surface in the submissions or alerts area)

## Prisma Models

DownloadRequest
- id
- submissionId — FK
- projectId — FK (denormalized)
- creatorId — FK
- festivalId — FK (denormalized)
- organizerId — FK
- status — `pending | approved | denied`
- creatorNote (optional)
- organizerNote (optional)
- requestedAt
- resolvedAt (nullable)

## API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/v1/download-requests` | Creator: list own download requests |
| POST | `/api/v1/download-requests` | Creator: submit a download request |
| GET | `/api/v1/organizer/download-requests` | Organizer: list pending requests for their festivals |
| PATCH | `/api/v1/organizer/download-requests/:id` | Organizer: approve or deny a request |

## Validation (Zod)

Create request:
- `submissionId` required, must belong to authenticated creator

Resolve request:
- `status` must be `approved | denied`
- `organizerNote` optional string

## Business Rules

- A creator can only request a download for their own submissions
- One active request per submission at a time (cannot have two `pending` requests for the same submission)
- Approved requests provide a time-limited download link — **assumption: 48-hour expiry**
- Organizer notification is sent when a request is submitted (see `notifications.md`)
- Creator notification is sent when a request is resolved

## Authorization

| Action | Allowed roles |
|--------|---------------|
| Create request | Authenticated creator (submission owner) |
| View own requests | Authenticated creator |
| Approve / deny | Festival organizer (owner of the related festival) |

## Dependencies

- `submissions` — request is tied to a specific submission
- `notifications` — notify on request creation and resolution

## Assumptions

- The download itself (screener file) is stored externally (e.g. S3); the backend issues a signed URL
- Download request is only relevant post-submission; the creator cannot re-download before the deadline
