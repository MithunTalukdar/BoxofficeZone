# Module: Creators

## Purpose
Public creator profiles for filmmakers, screenwriters, musicians, and other creative professionals. Each creator has a profile page accessible by username.

## Frontend
- `/creators/[username]` — Public creator profile (hero, bio, stats, projects list, gallery, news, attachments, education, personal details, contact, social links, awards)
- Creator dashboard → Edit Profile / Manage Profile panel
- Creator dashboard → Account Settings panel

## Prisma Models

CreatorProfile
- id
- userId — FK to User (1:1)
- username (unique, URL slug)
- name
- bio
- designation (e.g. "Filmmaker", "Screenwriter")
- profileImage
- bannerImage
- country
- countryCode (ISO 2-letter)
- city
- language
- memberSince (year string)
- isVerified — boolean
- companyName
- companyRegistrationNumber
- address
- postalCode
- email (contact, may differ from auth email)
- phone
- totalSubmissions — int (computed or cached)
- totalAwards — int (computed or cached)
- totalOfficialSelections — int (computed or cached)
- createdAt / updatedAt

CreatorEducation
- id
- creatorId — FK
- degree
- fieldOfStudy
- institution
- year (string, e.g. "2018 - 2020")
- sortOrder

CreatorPersonalDetails
- id (1:1 with CreatorProfile)
- creatorId — FK
- birthDate
- livesIn
- gender
- nationality
- height
- weight
- zodiacSign
- eyeColor
- skinColor
- married
- children
- customFieldLabel / customFieldValue

CreatorContactVisibility
- id (1:1 with CreatorProfile)
- creatorId — FK
- email — `public | festival | private`
- phone — `public | festival | private`
- company — `public | festival | private`
- registration — `public | festival | private`
- address — `public | festival | private`
- postalCode — `public | festival | private`
- city — `public | festival | private`
- country — `public | festival | private`

CreatorGallery
- id
- creatorId — FK
- url
- sortOrder

CreatorNews
- id
- creatorId — FK
- title
- source
- date
- url
- imageUrl
- sortOrder

CreatorAttachment
- id
- creatorId — FK
- title
- fileSize
- fileType
- url
- sortOrder

CreatorSocialLink
- id
- creatorId — FK
- platform
- url

## API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/v1/creators` | List creator profiles (paginated) |
| GET | `/api/v1/creators/:username` | Get creator public profile |
| PATCH | `/api/v1/creators/me` | Update own creator profile |
| GET | `/api/v1/creators/me` | Get own full creator profile (includes private fields) |

## Validation (Zod)

- `username` URL-safe, lowercase, 3–30 chars, unique
- `email` valid format if provided
- `countryCode` 2-letter ISO code
- `contactVisibility` fields must be `public | festival | private`

## Business Rules

- One creator profile per user account
- `username` cannot be changed after a period (e.g. 30 days) — **assumption**
- Contact fields respect `contactVisibility` settings: `private` = only owner; `festival` = owner + festival organizers with active submissions; `public` = everyone
- Personal details (birthDate, weight, etc.) are always private unless visibility is explicitly set — **assumption: always private**
- `totalSubmissions`, `totalAwards`, `totalOfficialSelections` are denormalized counters, updated when submissions change

## Authorization

| Action | Allowed roles |
|--------|---------------|
| View public profile | Public |
| View contact (festival-level) | Authenticated organizer with an active submission from that creator |
| Edit own profile | Authenticated creator (owner) |

## Dependencies

- `auth` — userId link
- `projects` — projects listed on creator profile
- `submissions` — stats derived from submission records

## Assumptions

- A creator profile is auto-created on sign-up with default values
- The `TrackRecord` section on the public profile is derived from project awards (no separate model)
- News on the creator profile is self-submitted by the creator (not scraped)
