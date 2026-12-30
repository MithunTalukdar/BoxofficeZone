# Module: Support

## Purpose
Users can submit support tickets and view their ticket history. BOZ staff respond to tickets. Both creator and organizer dashboards include a Support/Help panel.

## Frontend
- Creator dashboard → Support / Help panel (submit ticket, view open tickets)
- Organizer dashboard → Support panel (same)

## Prisma Models

SupportTicket
- id
- userId — FK
- subject
- category — string (e.g. "Billing", "Technical", "Account", "Festival")
- body
- status — `open | in_progress | resolved | closed`
- priority — `low | normal | high` (default: `normal`)
- attachmentUrls — string[]
- createdAt / updatedAt

SupportMessage
- id
- ticketId — FK
- authorId — FK (user or admin)
- body
- isStaff — boolean
- createdAt

## API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/v1/support/tickets` | List own support tickets |
| POST | `/api/v1/support/tickets` | Create support ticket |
| GET | `/api/v1/support/tickets/:id` | Get ticket with messages |
| POST | `/api/v1/support/tickets/:id/messages` | Reply to a ticket |
| PATCH | `/api/v1/support/tickets/:id/close` | Close own ticket |

## Validation (Zod)

Create ticket:
- `subject` required, max 200 chars
- `category` required
- `body` required, non-empty

Reply:
- `body` required, non-empty

## Business Rules

- Users can only view and reply to their own tickets
- A closed ticket cannot receive new messages
- Staff responses are marked with `isStaff = true` — staff actions are admin-scope only
- Ticket creation sends an email confirmation to the user — **assumption**

## Authorization

| Action | Allowed roles |
|--------|---------------|
| Create / view / reply / close | Authenticated user (own tickets) |
| Admin: view all tickets, respond | Admin role |

## Dependencies

- `auth` — user identity

## Assumptions

- Staff/admin ticketing interface is out of scope for this spec; only the user-facing side is specified here
- File attachments are stored externally (S3); `attachmentUrls` stores the resulting URLs
