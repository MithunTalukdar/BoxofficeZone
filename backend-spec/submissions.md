# Module: Submissions

## Purpose
Tracks a creator's project being submitted to a festival category. The submission has a fee, a lifecycle status, and is visible to both creator and organizer dashboards.

## Frontend
- Creator dashboard → My Submissions panel (filter by status, search, paginate, export, archive)
- Creator dashboard → Dashboard panel (submission map, recent activity)
- Organizer dashboard → Submissions panel (review, change status, assign judges, bulk actions)
- Festival detail page → Categories section shows deadlines/fees used at submission time

## Prisma Models

Submission
- id
- projectId — FK to Project
- festivalId — FK to Festival
- categoryId — FK to FestivalCategory
- creatorId — FK to User
- organizerId — FK to User (denormalized from festival)
- status — enum (see below)
- fee — decimal (fee paid at time of submission)
- currency
- deadlineLabel (e.g. "Early Bird Deadline")
- screenerUrl (optional)
- notes (optional, creator notes)
- isArchived — boolean (creator can archive)
- judgeId — FK to User (nullable, assigned judge)
- hasCertificate — boolean
- paymentId — FK to Payment (nullable)
- submittedAt
- updatedAt

## Submission Status Enum

```
Under Review
In Consideration
Disqualified
Withdrawn
Selected
Not Selected
Award/Prize Winner
Nominee
Finalist
Semi-Finalist
Quarter-Finalist
Group Stage
Honorable Mention
```

## API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/v1/submissions` | Creator: list own submissions |
| POST | `/api/v1/submissions` | Creator: submit project to festival |
| PATCH | `/api/v1/submissions/:id/archive` | Creator: archive/unarchive submission |
| DELETE | `/api/v1/submissions/:id` | Creator: withdraw submission |
| GET | `/api/v1/organizer/submissions` | Organizer: list submissions for their festivals |
| PATCH | `/api/v1/organizer/submissions/:id/status` | Organizer: update submission status |
| PATCH | `/api/v1/organizer/submissions/:id/judge` | Organizer: assign judge |
| POST | `/api/v1/organizer/submissions/export` | Organizer: export submissions (CSV) |

## Validation (Zod)

Submit:
- `projectId` required, must belong to authenticated creator
- `festivalId` required, festival must accept submissions
- `categoryId` required, must belong to the festival
- `screenerUrl` valid URL if provided

Status update (organizer):
- `status` must be one of the valid status enum values

## Business Rules

- A project can only be submitted once per festival category
- Submission is blocked if the festival's `acceptSubmissions` is false
- Submission is blocked if the category deadline has passed
- Fee is captured at submission time and stored — it does not change retroactively
- Only the submitting creator can archive or withdraw a submission
- Withdrawal changes status to `Withdrawn` and is irreversible — **assumption**
- Only the festival organizer can change the submission status
- Organizer cannot change status once it is `Disqualified` or `Withdrawn` — **assumption**
- `hasCertificate` is set by the organizer when publishing results

## Authorization

| Action | Allowed roles |
|--------|---------------|
| Submit project | Authenticated creator (project owner) |
| View own submissions | Authenticated creator |
| Archive/withdraw | Submitting creator |
| View festival submissions | Festival organizer (owner) |
| Update status / assign judge | Festival organizer (owner) |

## Dependencies

- `auth` — creator and organizer identity
- `projects` — project being submitted
- `festivals` — target festival and category
- `payments` — fee payment linked to submission
- `judges` — judge assignment

## Assumptions

- Payment is processed before a submission is confirmed (or submission is created in `pending` state awaiting payment)
- The festival `autoConfirm` setting skips manual status change to `In Consideration` after payment
- Download requests (creator asking organizer for their screener back) are a separate lightweight flow (see `download-requests.md`)
