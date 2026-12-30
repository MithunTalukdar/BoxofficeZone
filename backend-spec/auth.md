# Module: Auth

## Purpose
User registration, login, session management, and account type selection. Handled primarily by Better Auth; this module documents the custom fields and conventions on top of it.

## Frontend
- `/` — AuthModal accessible from Navbar (Sign In / Sign Up)
- Sign-up collects: name, email, password, phone (optional). There is a single, unified sign-up flow — no account-type selection.
- Google OAuth button present on the modal
- Session payload stored in cookie and localStorage: `{ name, email, role, image, id }`
- Every account is one parent user that can hold both a creator profile and an organizer profile. `role` on the session represents the *currently active mode* (which dashboard/profile is in view), not a fixed account type — see "Switching Modes" below.

## Prisma Models

User (managed by Better Auth, extended with custom fields)
- id
- name
- email
- emailVerified
- image
- phone (nullable)
- role — `creator | organizer | admin`
- membership — `free | pro | premium` (default: `free`)
- hasOrganizerAccount — boolean (default: false)
- createdAt
- updatedAt

## API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| POST | `/auth/sign-up/email` | Register with email/password |
| POST | `/auth/sign-in/email` | Sign in with email/password |
| POST | `/auth/sign-out` | Sign out (clear session) |
| GET | `/auth/session` | Get current session |
| POST | `/auth/callback/google` | Google OAuth callback (Better Auth) |
| PATCH | `/api/v1/account/role` | Switch the active mode (`creator` \| `organizer`) for the signed-in user — see "Switching Modes" |

## Validation (Zod)

Sign-up:
- `name` required, non-empty
- `email` must be valid email format
- `password` minimum 8 characters
- `phone` optional, valid phone format if provided
- `role` is not accepted as sign-up input — the field is server-controlled (`input: false` on the Better Auth additional field) and always defaults to `creator`

Sign-in:
- `email` required, valid format
- `password` required

Switch mode (`PATCH /api/v1/account/role`):
- `role` required, one of `creator`, `organizer`

## Business Rules

- Email must be unique across all users
- There is no account-type choice at sign-up; every account is created in `creator` mode
- `role` is the currently active mode, not a permanent account type — it is changed via `PATCH /api/v1/account/role`, not the auth flow
- Switching to `organizer` for the first time sets `hasOrganizerAccount = true` permanently (unlocks the organizer profile); switching back to `creator` never resets it
- Google OAuth users get `role` defaulted to `creator`
- `rememberMe: true` extends session TTL to 1 year; `false` uses a short-lived session

## Switching Modes

- One parent `User` account backs both a creator profile (`creators.md`) and an organizer profile. There is no separate organizer account or organizer sign-up.
- `PATCH /api/v1/account/role` sets the active mode on the User record. The frontend (Navbar "Be an Organizer" / "Switch Account" action) calls this instead of mutating local state, so the mode persists across reloads and devices.
- Each mode has its own profile data and dashboard (creator dashboard + `EditProfilePanel`; organizer dashboard + `OrgEditProfilePanel`) that can be edited independently — switching modes does not affect the other profile's data.

## Authorization

- All auth endpoints are public (unauthenticated)
- Session endpoint returns `null` data if not authenticated (200 OK)
- `PATCH /api/v1/account/role` requires an authenticated session; a user may only change their own role

## Dependencies

- `creators` — creator profile associated with the User
- `account-settings` — organizer profile management shares the User record

## Assumptions

- Better Auth handles password hashing, session tokens, and OAuth flows internally
- The `role` field on the Better Auth user model is a custom extension
- Phone number is stored but not used for OTP/2FA in the current scope
