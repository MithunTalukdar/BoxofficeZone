# Module: API & Webhooks

## Purpose
Allows creators and organizers to programmatically integrate with BOZ. Creators/organizers can generate API keys and configure webhooks that fire on platform events.

## Frontend
- Creator dashboard → API & Webhooks panel
- Organizer dashboard → API & Webhooks panel
- Organizer dashboard → Integration panel (third-party embeds, e.g. FilmFreeway import)

## Prisma Models

ApiKey
- id
- userId — FK
- name (label for the key)
- keyHash (hashed; plaintext shown only at creation)
- prefix (first 8 chars, shown in list for identification)
- scopes — string[] (e.g. `["submissions:read", "projects:read"]`)
- lastUsedAt (nullable)
- expiresAt (nullable)
- isActive — boolean
- createdAt

Webhook
- id
- userId — FK
- url (target endpoint)
- events — string[] (event types to subscribe to)
- secret (for HMAC signature verification)
- isActive — boolean
- lastDeliveredAt (nullable)
- failureCount — int (default 0)
- createdAt

WebhookDelivery
- id
- webhookId — FK
- event
- payload — JSON
- statusCode (nullable)
- responseBody (nullable)
- success — boolean
- attemptedAt

## API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/v1/api-keys` | List own API keys |
| POST | `/api/v1/api-keys` | Create API key (returns plaintext once) |
| DELETE | `/api/v1/api-keys/:id` | Revoke API key |
| GET | `/api/v1/webhooks` | List own webhooks |
| POST | `/api/v1/webhooks` | Create webhook |
| PATCH | `/api/v1/webhooks/:id` | Update webhook |
| DELETE | `/api/v1/webhooks/:id` | Delete webhook |
| GET | `/api/v1/webhooks/:id/deliveries` | View delivery log |
| POST | `/api/v1/webhooks/:id/test` | Send a test event |

## Validation (Zod)

Create API key:
- `name` required
- `scopes` array, each must be a valid scope string
- `expiresAt` optional, must be in the future

Create webhook:
- `url` valid HTTPS URL
- `events` non-empty array of valid event type strings

## Business Rules

- API key plaintext is shown only once at creation — the backend stores a hash
- Webhooks are delivered with an `X-BOZ-Signature` HMAC-SHA256 header for verification
- Webhook deliveries are retried up to 3 times on failure (exponential backoff)
- Webhooks with `failureCount >= 5` are auto-disabled
- API keys are tied to the user's role and cannot access resources beyond their scopes
- Revoked keys are immediately rejected

## Authorization

| Action | Allowed roles |
|--------|---------------|
| Manage API keys | Authenticated user (creator or organizer) |
| Manage webhooks | Authenticated user |

## Dependencies

- `auth` — user identity and role
- All other modules — webhook events are triggered by actions across the platform

## Assumptions

- Available webhook event types mirror the notification types (see `notifications.md`)
- Scopes follow a `resource:action` pattern (e.g. `submissions:read`, `festivals:write`)
- Public API (for third-party integrations) uses API key auth via `Authorization: Bearer <key>` header
- The Integration panel (FilmFreeway import etc.) is a separate UI-only feature in the current scope — no backend action required yet
