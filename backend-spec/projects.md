# Module: Projects

## Purpose
Creators upload and manage their film/media projects. Projects have a public detail page and appear in the browse listing. Projects are what gets submitted to festivals.

## Frontend
- `/projects` — Browse all projects with filters (category, project type, language, country, membership, tags)
- `/projects/[slug]` — Project detail page (about, credits, specs, awards, gallery, news, attachments, accreditations, social links)
- `/projects/upload` — Multi-step project creation form (creator dashboard: "Manage Project" panel)
- Creator dashboard → My Projects panel
- Home page — Featured projects section

## Prisma Models

Project
- id
- slug (unique)
- title
- about
- coverImage
- category — string (e.g. "Feature Film", "Short Film", "Documentary")
- projectType — string (e.g. "Film", "Script", "Dance", "Music")
- duration — string (e.g. "98 mins")
- language
- country
- completionYear
- aspectRatio
- colorGrading
- soundMix
- format (e.g. "4K Digital")
- directedBy
- producedBy
- isVerified — boolean
- membership — `free | pro | premium`
- isSponsored — boolean
- visibility — `public | private | draft | festival`
- downloadPermission — `request | allow`
- filePrivacy — `public | private | festival | password`
- filePassword (nullable, hashed)
- projectWebsite
- mainProjectUrl
- mainProjectType — `video | photo`
- trailerUrl
- trailerType — `video | photo`
- trailerTitle
- tags — string[]
- genres — string[]
- profileRoles — string[] (roles the creator played, e.g. "Director")
- creatorId — FK to User
- createdAt / updatedAt

ProjectCredit
- id
- projectId — FK
- role
- name
- sortOrder

ProjectSpec
- id
- projectId — FK
- label
- value
- sortOrder

ProjectAward
- id
- projectId — FK
- festival
- category
- year
- type — `won | nominated | official-selection`
- country
- place
- date
- sortOrder

ProjectGallery
- id
- projectId — FK
- url (image or video)
- type — `file | link`
- name
- sortOrder

ProjectAttachment
- id
- projectId — FK
- title
- url
- fileSize
- fileType
- sortOrder

ProjectNews
- id
- projectId — FK
- newsName
- publisherName
- thumbnailUrl
- newsUrl
- sortOrder

ProjectAccreditation
- id
- projectId — FK
- organization
- title
- date
- description
- country
- sortOrder

ProjectSocialLink
- id
- projectId — FK
- platform
- url

## API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/v1/projects` | List projects (paginated, filtered) |
| GET | `/api/v1/projects/:slug` | Get project detail |
| POST | `/api/v1/projects` | Create project (creator) |
| PATCH | `/api/v1/projects/:id` | Update project (owner) |
| DELETE | `/api/v1/projects/:id` | Delete project (owner) |
| GET | `/api/v1/projects/featured` | Get home-page featured projects |
| GET | `/api/v1/projects/me` | List current user's projects |

## Validation (Zod)

- `title` required
- `slug` URL-safe, unique
- `category` required
- `projectType` required
- `visibility` must be `public | private | draft | festival`
- `downloadPermission` must be `request | allow`
- `filePrivacy` must be `public | private | festival | password`
- `filePassword` required if `filePrivacy` is `password`
- Award `type` must be `won | nominated | official-selection`
- `mainProjectType` / `trailerType` must be `video | photo` if URL provided

## Business Rules

- Only the owning creator can edit or delete their project
- A project in `draft` visibility is only visible to its creator
- Projects can only be submitted to festivals (Submission module) — not the other way around
- Download requests are tracked separately (DownloadRequests module)
- `filePassword` must be stored hashed; send plain text at creation, compare at access time

## Authorization

| Action | Allowed roles |
|--------|---------------|
| Browse / view public projects | Public |
| Create project | Authenticated creator |
| Edit / delete project | Project owner |
| View private/festival projects | Owner or authenticated festival organizer (for submissions) |

## Dependencies

- `auth` — creator ownership
- `submissions` — projects are submitted to festivals via this module
- `creators` — public project page links back to creator profile

## Assumptions

- `isSponsored` and `isOnHome` are admin-controlled flags (promotion)
- Multiple projects per creator are allowed
- `genres` and `categories` come from predefined filter lists (see `lib/filters.ts`)
