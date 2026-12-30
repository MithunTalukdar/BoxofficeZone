# Module: Reviews & Ratings

## Purpose
Creators can review festivals they have submitted to. Organizers can respond to reviews. Reviews appear on the festival detail page and in both dashboards.

## Frontend
- Festival detail page → Reviews tab (public)
- Creator dashboard → Reviews & Ratings panel (manage own reviews, view received feedback)
- Organizer dashboard → Reviews panel (view and respond to reviews on own festivals)

## Prisma Models

Review
- id
- festivalId — FK
- creatorId — FK
- rating — int (1–5)
- text
- visibility — `public | private | anonymous`
- subRatings — JSON `{ communication, quality, hospitality, value, networking }` (each nullable int 1–5)
- organizerResponse (nullable)
- organizerResponseDate (nullable)
- isVerified — boolean (verified if creator has a completed submission to that festival)
- createdAt / updatedAt

## API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/v1/festivals/:id/reviews` | Get public reviews for a festival |
| POST | `/api/v1/festivals/:id/reviews` | Creator: post a review |
| PATCH | `/api/v1/reviews/:id` | Creator: edit own review |
| DELETE | `/api/v1/reviews/:id` | Creator: delete own review |
| POST | `/api/v1/organizer/reviews/:id/respond` | Organizer: respond to a review |
| GET | `/api/v1/creator/reviews` | Creator: list own reviews |
| GET | `/api/v1/organizer/reviews` | Organizer: list reviews on own festivals |

## Validation (Zod)

Post/edit review:
- `rating` integer 1–5
- `text` required, non-empty
- `visibility` must be `public | private | anonymous`
- Sub-ratings optional, integers 1–5 if provided

Organizer response:
- `response` required, non-empty

## Business Rules

- A creator can post one review per festival
- Only creators with a completed submission (`status != Withdrawn`) to that festival can post a review — `isVerified = true`
- Creators can edit or delete their own reviews
- Organizers can respond once per review; response can be updated
- `private` reviews are visible only to the creator and organizer
- `anonymous` reviews hide the creator's name on the public page
- Organizer cannot delete reviews, only respond

## Authorization

| Action | Allowed roles |
|--------|---------------|
| View public reviews | Public |
| Post / edit / delete review | Authenticated creator (with verified submission) |
| Respond to review | Festival organizer (owner) |

## Dependencies

- `festivals` — reviews belong to a festival
- `submissions` — submission must exist for verified review eligibility
- `auth` — identity

## Assumptions

- Review moderation (flagging, hiding) is admin-only and out of scope for the initial implementation
- Average rating for a festival is computed on read (or cached as a denormalized field on Festival)
