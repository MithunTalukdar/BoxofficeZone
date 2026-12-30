# Module: Judges

## Purpose
Organizers can add judges to their festivals and assign them to review specific submissions. Judges may be external users or internal team members.

## Frontend
- Organizer dashboard → Manage Judges panel (add, list, remove judges)
- Organizer dashboard → Submissions panel (assign judge to a submission)

## Prisma Models

Judge
- id
- festivalId — FK
- userId — FK (nullable — judge may not be a platform user)
- name
- email
- bio (optional)
- profileImage (optional)
- isActive — boolean
- invitedAt
- acceptedAt (nullable)

## API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/v1/organizer/judges` | List judges for own festival |
| POST | `/api/v1/organizer/judges` | Add a judge (invite by email) |
| DELETE | `/api/v1/organizer/judges/:id` | Remove a judge |
| PATCH | `/api/v1/organizer/submissions/:id/judge` | Assign judge to submission |

## Validation (Zod)

Add judge:
- `name` required
- `email` valid format
- `festivalId` required

Assign:
- `judgeId` required, must belong to the same festival

## Business Rules

- Judges can only be assigned to submissions within their festival
- Removing a judge unassigns them from all their submissions (sets `judgeId` to null)
- Judge invitations send an email notification — **assumption: out of scope for now, stored as pending**
- A judge who is also a platform user can be linked via `userId`

## Authorization

| Action | Allowed roles |
|--------|---------------|
| Manage judges | Festival organizer (owner) |
| Assign judge to submission | Festival organizer (owner) |

## Dependencies

- `festivals` — scoped to a festival
- `submissions` — judge is assigned to a submission

## Assumptions

- Judges do not have a separate login or submission-review interface in the current scope
- Judge management is purely for the organizer's record-keeping at this stage
