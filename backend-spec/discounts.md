# Module: Discounts & Waivers

## Purpose
Organizers create discount codes (percentage or fixed) and deadline waiver codes for their festivals. Codes are applied by creators at submission checkout or ticket checkout.

## Frontend
- Organizer dashboard → Discount & Waiver Codes panel
- `/festivals/checkout` → Payment step accepts coupon code input
- Festival detail page shows `creatorCouponCode` and `buyerCouponCode` as hints

## Prisma Models

DiscountCode
- id
- festivalId — FK
- organizerId — FK (denormalized)
- code — string (unique per festival)
- type — `percentage | fixed`
- value — decimal (percentage 0–100, or fixed amount)
- appliesTo — `submissions | tickets | both`
- maxUses — int (nullable = unlimited)
- currentUses — int (default 0)
- expiryDate
- status — `active | paused | expired`
- isDeadlineWaiver — boolean (false for discount codes)
- extendDays — int (nullable, only for waiver type)
- appliesToDeadlineLabel — string (nullable, e.g. "Regular Deadline")
- createdAt

## API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/v1/organizer/discount-codes` | List discount/waiver codes for own festivals |
| POST | `/api/v1/organizer/discount-codes` | Create a discount or waiver code |
| PATCH | `/api/v1/organizer/discount-codes/:id` | Update code (pause, change expiry) |
| DELETE | `/api/v1/organizer/discount-codes/:id` | Delete a code |
| POST | `/api/v1/discount-codes/validate` | Validate a code (returns discount amount or extended deadline) |

## Validation (Zod)

Create:
- `code` required, alphanumeric + hyphens/underscores, uppercase normalized
- `type` must be `percentage | fixed`
- `value` positive number; if percentage, max 100
- `appliesTo` must be `submissions | tickets | both`
- `maxUses` positive integer if provided
- `expiryDate` must be in the future
- If `isDeadlineWaiver`: `extendDays` positive integer required

Validate:
- `code` required
- `festivalId` required
- `appliesTo` context (`submissions | tickets`) required

## Business Rules

- Codes are scoped to a specific festival — they cannot be used on other festivals
- `currentUses` increments atomically when a code is applied to a completed payment
- Expired or paused codes are rejected at validation
- A code with `maxUses` reached is rejected
- `status` auto-sets to `expired` when `expiryDate` is past — computed at validation time (or via cron)
- A deadline waiver code extends the applicable deadline by `extendDays` for the submitting creator only — **assumption**
- Deleting a code does not retroactively affect past payments that used it

## Authorization

| Action | Allowed roles |
|--------|---------------|
| Create / manage codes | Festival organizer (owner) |
| Validate a code | Authenticated user (creator or ticket buyer) |

## Dependencies

- `festivals` — codes are scoped to a festival
- `payments` — codes are applied during payment
- `submissions` — deadline waiver codes affect submission deadlines

## Assumptions

- The `creatorCouponCode` and `buyerCouponCode` on the Festival model are simple display hints entered by the organizer during festival creation — they are separate from the full DiscountCode model and can be treated as legacy/shorthand fields
- Automatic expiry status update can happen lazily at validation time rather than requiring a cron
