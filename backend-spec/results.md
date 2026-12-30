# Module: Results & Certificates

## Purpose
Organizers publish festival results (selections, awards, winners). Creators view their results, download result letters, certificates, and festival laurels from their dashboard.

## Frontend
- Creator dashboard → Results & Certificates panel
- Creator dashboard → Dashboard panel (recent results widget)
- Organizer dashboard → Publish Results panel
- Organizer dashboard → Laurel Creator / Certificate Creator panels
- Festival detail page → Results tab

## Prisma Models

(FestivalResult and FestivalResultAttachment live in the `festivals` module — see `festivals.md`)

Laurel
- id
- festivalId — FK
- submissionId — FK (nullable — organizer can create generic or per-submission laurels)
- creatorId — FK
- type — `selection | winner | nomination | finalist | semi-finalist`
- imageUrl (generated or uploaded laurel image)
- downloadUrl
- isPublished — boolean
- publishedAt

Certificate
- id
- festivalId — FK
- submissionId — FK
- creatorId — FK
- title (e.g. "Official Selection Certificate")
- templateId (nullable, references a certificate template)
- imageUrl (generated certificate)
- downloadUrl
- isPublished — boolean
- publishedAt

CertificateTemplate (organizer-created template)
- id
- festivalId — FK
- name
- backgroundImageUrl
- fontStyle / fontColor
- layout (JSON/string describing placeholders)
- createdAt

## API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/v1/creator/results` | Creator: list own results across all submissions |
| GET | `/api/v1/creator/laurels` | Creator: list own downloadable laurels |
| GET | `/api/v1/creator/certificates` | Creator: list own downloadable certificates |
| POST | `/api/v1/organizer/results/publish` | Organizer: publish results for a festival |
| POST | `/api/v1/organizer/laurels` | Organizer: generate/upload laurels |
| POST | `/api/v1/organizer/certificates` | Organizer: generate certificates |
| GET | `/api/v1/organizer/certificate-templates` | Organizer: list templates |
| POST | `/api/v1/organizer/certificate-templates` | Organizer: create template |

## Validation (Zod)

Publish results:
- `festivalId` required
- `submissionIds` array required (submissions to mark with results)
- Each submission result: `submissionId`, `status` (valid status enum value)

Create laurel:
- `festivalId` required
- `type` required
- `imageUrl` or `templateId` required

## Business Rules

- Only the festival organizer can publish results
- Publishing results sets `hasCertificate = true` on qualifying submissions
- Creators can download laurels/certificates only after they are published
- `Laurel.type` must correspond to the submission's status (e.g. `winner` only if status is `Award/Prize Winner`)
- The organizer's `Publish Results` action triggers email notifications to affected creators (see `notifications.md`)
- Certificate generation can be templated (using organizer-created templates) or manual upload

## Authorization

| Action | Allowed roles |
|--------|---------------|
| View own results/laurels/certificates | Authenticated creator |
| Publish results | Festival organizer (owner) |
| Create laurels / certificates | Festival organizer (owner) |
| Manage certificate templates | Festival organizer (owner) |

## Dependencies

- `festivals` — festival result record
- `submissions` — per-submission result status
- `notifications` — notify creators on result publication

## Assumptions

- Laurel image generation (with festival branding + creator name) is an async operation — the `imageUrl` is populated after generation
- Certificate PDF generation is similarly async
- "Download Laurels" in the creator dashboard downloads the festival-generated laurel image for use in promotion
