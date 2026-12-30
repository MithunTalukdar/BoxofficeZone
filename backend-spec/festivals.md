# Module: Festivals

## Purpose
Core module for festival listings, detail pages, and public browsing. Organizers create and manage festivals; creators and the public browse and view them.

## Frontend
- `/festivals` — Browse/search all festivals with filters (category, location, deadline, event type, membership tier, tags, sponsored)
- `/festivals/[slug]` — Festival detail page (about, categories/deadlines, awards, rules, gallery, reviews, results, organizers, contact, status updates, venues)
- `/buy-and-sell` — Alternative listing view of festivals (same data, different layout)
- Home page (`/`) — Featured/hero festivals, spotlight sections

## Prisma Models

Festival
- id
- slug (unique)
- name
- description
- location
- language
- timezone
- isOnline — boolean
- eventTypes — string[] (e.g. "Film Festival", "Screenplay Competition")
- badge — `NEW | OPEN | SOON | CLOSED`
- isSponsored — boolean
- isVerified — boolean
- isAccredited — boolean
- membership — `free | pro | premium`
- yearsRunning — int
- openDate
- submissionCloseDate (main deadline)
- notificationDate
- resultPublishDate
- eventStartDate
- eventEndDate
- fromTime / toTime
- hasTickets — boolean
- creatorCouponCode / creatorCouponDiscount
- buyerCouponCode / buyerCouponDiscount
- awardsDescription
- coverImage
- logo
- tags — string[]
- phone / email / address / website
- organizerId — FK to User
- visibility — `public | private | draft | creator`
- acceptSubmissions — boolean
- allowMultipleSubmissions — boolean
- requireScreenerLink — boolean
- autoConfirm — boolean
- publicResults — boolean
- showEntryFees — boolean
- dcpRequired — boolean
- trackingId (optional, for analytics)
- currency
- createdAt / updatedAt

FestivalCategory
- id
- festivalId — FK
- name
- deadlineTitle
- standardFee / premiumFee / proFee / studentFee
- completionDate
- projectOriginCountry / city / state
- studentOnly — boolean
- password (optional, for restricted categories)
- runtimeType — `under | over | between | null`
- runtimeValue / runtimeMax
- projectTypes — string[]
- sortOrder

FestivalDeadline
- id
- festivalId — FK
- categoryId — FK (nullable = applies to all)
- label
- date
- fee

FestivalVenue
- id
- festivalId — FK
- name
- address
- mapUrl
- assignedDates — string[] (date strings)

FestivalAward
- id
- festivalId — FK
- title
- description
- sortOrder

FestivalRule
- id
- festivalId — FK
- title
- description
- sortOrder

FestivalGallery
- id
- festivalId — FK
- url
- sortOrder

FestivalStatusUpdate
- id
- festivalId — FK
- date
- text
- type — `info | success | warning`

FestivalOrganizer (staff/team member, not the owning user)
- id
- festivalId — FK
- name
- designation
- image

FestivalResult
- id
- festivalId — FK
- edition
- image
- title
- description
- selections — int
- awards — int
- downloadUrl

FestivalResultAttachment
- id
- resultId — FK
- title
- description
- url
- fileSize / fileType

FestivalSocialLink
- id
- festivalId — FK
- platform
- url

## API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/v1/festivals` | List festivals (paginated, filtered) |
| GET | `/api/v1/festivals/:slug` | Get festival detail |
| POST | `/api/v1/festivals` | Create festival (organizer) |
| PATCH | `/api/v1/festivals/:id` | Update festival (owner organizer) |
| DELETE | `/api/v1/festivals/:id` | Delete festival (owner organizer) |
| GET | `/api/v1/festivals/:id/reviews` | Get reviews for a festival |
| POST | `/api/v1/festivals/:id/reviews` | Post a review (creator) |
| GET | `/api/v1/festivals/featured` | Get home-page featured festivals |

## Validation (Zod)

Create/update festival:
- `name` required
- `slug` URL-safe, unique
- `openDate` and `submissionCloseDate` required; close must be after open
- `email` valid format if provided
- `currency` must be one of supported currencies
- `membership` must be `free | pro | premium`
- `visibility` must be `public | private | draft | creator`
- `badge` must be `NEW | OPEN | SOON | CLOSED`

Review:
- `rating` integer 1–5
- `text` required, non-empty
- `visibility` must be `public | private | anonymous`
- Sub-ratings (communication, quality, etc.) optional integers 1–5

## Business Rules

- Only the owning organizer can edit or delete their festival
- A festival in `draft` visibility is only visible to its organizer
- `badge` can be computed dynamically from dates but is also stored for manual override
- Submission fees vary by membership tier — stored per category/deadline combination
- Festival cannot be deleted if it has active submissions
- `trackingId` is for third-party analytics embed (e.g. Google Analytics); no backend processing needed

## Authorization

| Action | Allowed roles |
|--------|---------------|
| Browse / view | Public |
| Post review | Authenticated creator |
| Create festival | Organizer |
| Edit / delete festival | Festival owner (organizer) |
| Publish results | Festival owner (organizer) |

## Dependencies

- `auth` — organizer ownership via `organizerId`
- `submissions` — cannot delete festival with submissions
- `reviews` — embedded in festival detail
- `tickets` — `hasTickets` flag drives checkout availability

## Assumptions

- `isOnHome` and `isOnSponsoredGrid` flags are managed by admins (or via a sponsorship/promotion module)
- The "Buy & Sell" page uses the same festival data with an alternative UI — no separate model needed
- Festival review sub-ratings (communication, quality, hospitality, value, networking) are optional
- Organizer responses to reviews are stored on the review record
