# Module: Membership & Upgrade

## Purpose
Manages creator and organizer membership tiers (Free, Pro, Premium). Tier affects submission fees, platform features, and visibility. Upgrade is initiated from both dashboards.

## Frontend
- Creator dashboard → Upgrade to Pro/Premium panel
- Organizer dashboard → Upgrade panel
- Home page → Pricing section (Free / Pro Creator / Festival Organizer tiers)
- Festival detail → Category deadlines show per-tier fees (Premium/Pro/Standard/Student)

## Prisma Models

Membership is stored directly on the User model (see `auth.md`).

MembershipPlan
- id
- name — `free | pro | premium`
- targetRole — `creator | organizer`
- priceMonthly — decimal
- priceAnnual — decimal
- features — string[] (display list)
- isActive — boolean

MembershipSubscription
- id
- userId — FK
- planId — FK
- status — `active | cancelled | expired | trialing`
- billingCycle — `monthly | annual`
- currentPeriodStart
- currentPeriodEnd
- cancelledAt (nullable)
- gatewaySubscriptionId (external)
- createdAt

## API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/v1/membership/plans` | List available plans |
| GET | `/api/v1/membership/me` | Get current user's subscription |
| POST | `/api/v1/membership/subscribe` | Subscribe to a plan |
| POST | `/api/v1/membership/cancel` | Cancel current subscription |

## Validation (Zod)

Subscribe:
- `planId` required
- `billingCycle` must be `monthly | annual`
- `gateway` required (payment gateway for subscription billing)

## Business Rules

- Free tier has no subscription record
- Upgrading from Pro to Premium cancels the Pro subscription and creates a new Premium one
- `User.membership` is updated when subscription `status` becomes `active`
- Cancelled subscriptions remain active until `currentPeriodEnd`
- Submission fees at festivals use `User.membership` to determine the applicable fee tier (Premium < Pro < Standard)
- Student tier is a festival-level concept, not a platform membership tier — **assumption: student discount is a discount code, not a membership**

## Authorization

| Action | Allowed roles |
|--------|---------------|
| View plans | Public |
| Subscribe / cancel | Authenticated user |

## Dependencies

- `auth` — `User.membership` field
- `payments` — subscription billing goes through payment gateway

## Assumptions

- Subscription billing is handled by the payment gateway's recurring billing feature
- There is no free trial period in the current scope
- `premium` tier for creators = $9/mo Pro equivalent shown in the pricing section (exact pricing to be confirmed)
