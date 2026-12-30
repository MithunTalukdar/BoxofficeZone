# Module: Marketing & Promotional Services

## Purpose
Paid promotional services for creators (promote their projects) and organizers (promote their festivals). Includes ad creation tools, poster/banner generation, and marketing service packages.

## Frontend
- Creator dashboard → Marketing Services panel (available packages, active campaigns)
- Creator dashboard → Poster & Ad Creator panel (generate promotional images/ads)
- Organizer dashboard → Marketing panel (promote festival, manage campaigns)
- Organizer dashboard → Design Services panel (request design work from BOZ team)
- `/marketing` (Grow with BOZ page) — public marketing landing page
- `/creative-services` — creative services listing page

## Prisma Models

MarketingPackage (platform-defined packages)
- id
- name (e.g. "Featured Listing", "Homepage Spotlight")
- description
- targetRole — `creator | organizer | both`
- price — decimal
- currency
- durationDays — int
- features — string[]
- isActive — boolean

MarketingOrder
- id
- userId — FK
- packageId — FK
- festivalId — FK (nullable, for organizer)
- projectId — FK (nullable, for creator)
- status — `pending | active | completed | cancelled`
- startDate
- endDate
- paymentId — FK
- createdAt

AdCreation
- id
- userId — FK
- projectId — FK (nullable)
- festivalId — FK (nullable)
- title
- templateId (string, references a built-in template)
- customizations — JSON (colors, text, layout choices)
- generatedImageUrl (nullable)
- format — `poster | banner | social`
- createdAt

DesignServiceRequest
- id
- userId — FK (organizer)
- festivalId — FK (nullable)
- serviceType — string (e.g. "Logo Design", "Poster")
- description
- status — `submitted | in_progress | completed`
- attachmentUrls — string[]
- createdAt

## API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/v1/marketing/packages` | List available packages |
| POST | `/api/v1/marketing/orders` | Purchase a marketing package |
| GET | `/api/v1/marketing/orders/me` | List own marketing orders |
| POST | `/api/v1/marketing/ads` | Save an ad creation |
| GET | `/api/v1/marketing/ads/me` | List own ad creations |
| POST | `/api/v1/organizer/design-requests` | Submit a design service request |
| GET | `/api/v1/organizer/design-requests` | List own design requests |

## Validation (Zod)

Purchase package:
- `packageId` required
- Either `festivalId` or `projectId` required based on package target
- Payment details required

## Business Rules

- `MarketingOrder` activates after payment is confirmed
- Active orders set `isSponsored = true` on the related festival or `isOnHome = true` on the project — **assumption: admin still controls featured flags**
- Ad creations are stored but image generation may be async (via image service)
- Design service requests are handled manually by the BOZ team; status updates are admin-managed

## Authorization

| Action | Allowed roles |
|--------|---------------|
| View packages | Public |
| Purchase package | Authenticated user |
| Create ads | Authenticated user |
| Submit design request | Organizer |

## Dependencies

- `payments` — marketing package purchase
- `festivals` — promoted festival
- `projects` — promoted project

## Assumptions

- The ad/poster creator is primarily a frontend tool; the backend stores the configuration JSON and any generated image URL
- `isSponsored` and `isOnHome` flags may be set automatically by marketing orders or manually by admins — this needs a decision at implementation time
- Creative services page is informational in the current scope; service packages are managed by the BOZ team
