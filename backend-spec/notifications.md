# Module: Notifications

## Purpose
In-app and email notifications for creators and organizers. Covers submission status changes, result publications, festival updates, messages, and system alerts.

## Frontend
- Creator dashboard → My Inbox (Alerts panel) — in-app notification inbox
- Creator dashboard → Notifications Setup panel — per-event notification preferences
- Organizer dashboard → Notifications panel — organizer notification preferences and inbox
- Organizer dashboard → Festival Email panel — send bulk emails to submitters

## Prisma Models

Notification
- id
- userId — FK (recipient)
- type — enum (see below)
- title
- body
- isRead — boolean (default false)
- relatedEntityType — `submission | festival | ticket | payment | result`
- relatedEntityId
- createdAt

NotificationPreference
- id
- userId — FK (1:1)
- emailOnStatusChange — boolean
- emailOnResultPublished — boolean
- emailOnFestivalUpdate — boolean
- emailOnNewTicket — boolean
- emailOnPaymentConfirmed — boolean
- emailOnDownloadRequest — boolean
- emailOnNewMessage — boolean
- inAppOnStatusChange — boolean
- inAppOnResultPublished — boolean
- (mirrors above for in-app)
- createdAt / updatedAt

FestivalEmail (bulk email from organizer to submitters)
- id
- festivalId — FK
- organizerId — FK
- subject
- body
- recipientFilter — `all | selected | not_selected | pending`
- sentCount — int
- sentAt

## Notification Types (enum)

```
submission_received
submission_status_changed
result_published
festival_updated
festival_deadline_reminder
ticket_purchase_confirmed
payment_confirmed
download_request_received
download_request_approved
message_received
laurel_available
certificate_available
```

## API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/v1/notifications` | List own notifications (paginated) |
| PATCH | `/api/v1/notifications/:id/read` | Mark notification as read |
| PATCH | `/api/v1/notifications/read-all` | Mark all as read |
| GET | `/api/v1/notifications/preferences` | Get notification preferences |
| PATCH | `/api/v1/notifications/preferences` | Update notification preferences |
| POST | `/api/v1/organizer/festival-email` | Send bulk email to festival submitters |
| GET | `/api/v1/notifications/unread-count` | Get unread notification count |

## Validation (Zod)

Preferences update:
- All fields boolean

Festival email:
- `festivalId` required
- `subject` required, non-empty
- `body` required, non-empty
- `recipientFilter` must be `all | selected | not_selected | pending`

## Business Rules

- Notifications are created server-side by the system on relevant events (not by users directly)
- Email delivery respects `NotificationPreference` settings
- In-app notifications are always created; email is conditional on preferences
- Bulk festival emails are sent to submitters who match the `recipientFilter`
- Organizer cannot email creators who have unsubscribed from emails — **assumption: honor email preferences**
- Unread count is returned on each authenticated API response via a header or the session endpoint — **assumption**

## Authorization

| Action | Allowed roles |
|--------|---------------|
| View / manage own notifications | Authenticated user |
| Send bulk festival email | Festival organizer (owner) |

## Dependencies

- `auth` — recipient identity
- `submissions` — status-change trigger
- `results` — result publication trigger
- `tickets` — ticket purchase trigger
- `payments` — payment confirmation trigger

## Assumptions

- Email delivery uses a transactional email provider (e.g. Resend, SendGrid) — not in scope to specify
- Push notifications (mobile) are out of scope
- The "My Inbox" in the creator dashboard is the in-app Notification feed
