# Module: Account Settings

## Purpose
User-level settings for both creators and organizers: change password, manage email preferences, delete account, switch role, and manage linked accounts (e.g. add organizer account to creator profile).

## Frontend
- Creator dashboard → Account Settings panel
- Organizer dashboard → Account Settings panel
- Both dashboards → Accounts Setup panel (payout/billing account details — see `payments.md`)

## Prisma Models

No separate model. Settings live on the User model (see `auth.md`) and related profile models.

## API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| PATCH | `/api/v1/account/password` | Change password |
| PATCH | `/api/v1/account/email` | Change account email |
| DELETE | `/api/v1/account` | Delete own account |
| PATCH | `/api/v1/account/role` | Switch active mode (`creator` \| `organizer`); first switch to `organizer` unlocks the organizer profile (see `auth.md`) |
| GET | `/api/v1/account/me` | Get full account info |

## Validation (Zod)

Change password:
- `currentPassword` required
- `newPassword` minimum 8 characters
- `confirmPassword` must match `newPassword`

Change email:
- `newEmail` valid email format, unique

## Business Rules

- Password change requires the current password to be verified
- Email change sends a verification email to the new address before updating — **assumption**
- Account deletion is soft-delete: marks user as inactive, anonymizes personal data — **assumption**
- Every account starts in `creator` mode; switching to `organizer` mode for the first time sets `hasOrganizerAccount = true` and unlocks the organizer profile — there is no separate organizer sign-up
- Once unlocked, a user can switch freely between creator and organizer mode; each mode keeps its own profile data
- Deleting an account with active submissions or ongoing festivals must be blocked or handled gracefully

## Authorization

| Action | Allowed roles |
|--------|---------------|
| All account settings | Authenticated user (own account only) |

## Dependencies

- `auth` — user identity, password, email
- `creators` — associated creator profile
- `festivals` — must check for active festivals before account deletion

## Assumptions

- Two-factor authentication is out of scope for the initial implementation
- Session invalidation on password/email change is handled by Better Auth
