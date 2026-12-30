# Project: BoxOfficeZone

## Overview
BoxOfficeZone (BOZ) is a film-industry platform connecting filmmakers/creators with festivals and events. Creators submit projects to festivals, organizers manage those festivals and review submissions, and both parties can purchase tickets. The platform also provides marketing, promotional, and analytics tools.

## User Roles

| Role | Description |
|------|-------------|
| `creator` | Filmmaker, screenwriter, musician, or any creative professional. Submits projects, buys tickets, manages a public profile. |
| `organizer` | Festival or event organizer. Manages festivals, reviews submissions, issues results, sells tickets. |
| `admin` | Platform administrator (internal). Full access. |

A user selects their role at signup. A creator can optionally also hold an organizer account (`hasOrganizerAccount`).

## Authentication — Better Auth

- Email/password sign-up and sign-in
- Google OAuth (social login)
- Session stored as HTTP cookie (`SameSite=Lax`)
- `rememberMe` flag controls session lifetime
- Endpoints follow Better Auth conventions: `POST /auth/sign-up/email`, `POST /auth/sign-in/email`
- Password minimum length: 8 characters (frontend enforces 6; align to 8 on the backend)
- Role is stored in the user record and returned in the session payload

## Global API Conventions

- Base path: `/api/v1`
- Auth endpoints live at `/auth/*` (Better Auth handles these directly)
- All request bodies: `Content-Type: application/json`
- All responses: `Content-Type: application/json`

## Pagination / Search / Sorting

Query parameters used consistently across list endpoints:

| Param | Type | Description |
|-------|------|-------------|
| `page` | number | 1-based page number (default: 1) |
| `limit` | number | Items per page (default: 25, max: 100) |
| `q` | string | Full-text search query |
| `sort` | string | Field name to sort by |
| `order` | `asc` \| `desc` | Sort direction (default: `desc`) |

## Standard Response Format

```
{
  "data": <payload>,
  "meta": {
    "page": 1,
    "limit": 25,
    "total": 120,
    "totalPages": 5
  }
}
```

`meta` is omitted for non-list responses.

## Error Response Format

```
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable message",
    "details": [...]   // optional field-level errors
  }
}
```

HTTP status codes: `400` validation, `401` unauthenticated, `403` forbidden, `404` not found, `409` conflict, `500` server error.

## Shared Concepts

- **Membership tiers**: `free`, `pro`, `premium` — affect submission fees and feature access.
- **Slug**: URL-safe identifier derived from name/title, stored alongside the numeric ID.
- **SocialLink**: `{ platform: string, url: string }` — reused on festivals, projects, and creator profiles.
- **Visibility**: `public | private | draft | festival` — controls who can see a resource.
- **Submission status**: a shared enum used across the creator and organizer dashboards (see `submissions.md`).
- **Coupon/discount codes**: created by organizers, applied at checkout (see `discounts.md`).
