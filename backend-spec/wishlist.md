# Module: Wishlist

## Purpose
Creators can save festivals they are interested in to a wishlist for later reference or submission.

## Frontend
- Creator dashboard → My Wishlist panel
- Festival listing and detail pages — "Add to Wishlist" button

## Prisma Models

WishlistItem
- id
- userId — FK
- festivalId — FK
- addedAt
- (unique constraint: userId + festivalId)

## API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/v1/wishlist` | List own wishlist (paginated) |
| POST | `/api/v1/wishlist` | Add festival to wishlist |
| DELETE | `/api/v1/wishlist/:festivalId` | Remove festival from wishlist |

## Validation (Zod)

- `festivalId` required, must exist

## Business Rules

- A festival can appear only once per user's wishlist
- Adding an already-wishlisted festival returns 200 without duplicating
- Deleting a festival from the platform does not cascade-error; wishlist items for deleted festivals are cleaned up via cascade delete

## Authorization

| Action | Allowed roles |
|--------|---------------|
| View / manage wishlist | Authenticated creator |

## Dependencies

- `auth` — user identity
- `festivals` — festival being wishlisted

## Assumptions

- Only creators use the wishlist; organizers do not have this feature
- The wishlist is private (not visible to others)
