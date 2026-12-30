# Module: Payments

## Purpose
Processes monetary transactions for submission fees and ticket purchases. Integrates with third-party payment gateways — Razorpay and PayPal are both wired up as real (test-mode) gateways across checkout; Stripe is not implemented. Stores payment records for receipts and reports.

## Frontend
- `/festivals/checkout` → Step 3: Payment — shows gateway options (Razorpay, Stripe, PayPal, others)
- Creator dashboard → Reports panel (submission spend)
- Organizer dashboard → Reports panel (revenue from submissions and tickets)
- Organizer dashboard → Accounts Setup panel (payout/bank details)

## Prisma Models

Payment
- id
- userId — FK
- type — `submission | ticket`
- referenceId — submission or ticket order ID
- amount — decimal
- currency
- gateway — `razorpay | stripe | paypal`
- gatewayPaymentId (external payment ID)
- gatewayOrderId (external order ID, if applicable)
- status — `pending | completed | failed | refunded`
- couponCode (nullable, applied discount code)
- discountAmount — decimal (default 0)
- createdAt / updatedAt

PayoutAccount (organizer bank/payout details)
- id
- userId — FK (organizer)
- accountType — `bank | paypal | stripe_connect`
- accountName
- accountNumber (encrypted)
- bankName
- routingNumber / ifscCode (nullable)
- paypalEmail (nullable)
- isVerified — boolean
- createdAt

## API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| POST | `/api/v1/payments/initiate` | Create a payment order with the gateway |
| POST | `/api/v1/payments/verify` | Verify gateway callback / webhook |
| GET | `/api/v1/payments/:id` | Get payment details |
| GET | `/api/v1/payments/me` | List own payment history |
| POST | `/api/v1/organizer/payout-accounts` | Add payout account |
| GET | `/api/v1/organizer/payout-accounts` | Get own payout accounts |
| GET | `/api/v1/organizer/reports/revenue` | Organizer revenue report |
| GET | `/api/v1/creator/reports/spend` | Creator submission spend report |

## Validation (Zod)

Initiate payment:
- `type` must be `submission | ticket`
- `referenceId` required (submission ID or ticket order ID)
- `gateway` must be a supported gateway slug
- `currency` must be a supported currency code

Verify:
- `gatewayPaymentId` required
- `gatewayOrderId` required
- Signature verification handled via gateway SDK

## Business Rules

- Payment amount is computed server-side from the submission fee or ticket price — never trust client-submitted amounts
- Coupon discounts are applied server-side at payment initiation
- A `Submission` or `TicketOrder` is only confirmed after payment `status` becomes `completed`
- Failed payments do not confirm the submission/order
- Refunds are processed manually by admins (no self-service refund endpoint in scope)
- Payout accounts are for organizer payouts (platform → organizer), not creator payouts

## Authorization

| Action | Allowed roles |
|--------|---------------|
| Initiate / verify payment | Authenticated user |
| View own payments | Authenticated user (own records only) |
| Add/view payout account | Organizer |
| View revenue report | Organizer (own festivals only) |
| View spend report | Creator |

## Dependencies

- `auth` — user identity
- `submissions` — submission fee payments
- `tickets` — ticket order payments
- `discounts` — coupon code application

## Assumptions

- Razorpay is the primary gateway; Stripe is a secondary option — implement both using an adapter pattern
- `PayoutAccount` is stored but actual payout disbursement is handled manually or via a separate cron
- Currency conversion is not in scope; each festival defines its own currency
