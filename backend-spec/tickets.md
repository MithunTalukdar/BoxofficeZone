# Module: Tickets

## Purpose
Festival event tickets. Organizers configure ticket types and date-based pricing; attendees (creators or general public) purchase tickets through a multi-step checkout.

## Frontend
- `/festivals/[slug]` → "Get Tickets" CTA (only when `hasTickets` is true)
- `/festivals/checkout` — Multi-step checkout: Tickets → Details → Payment → Receipt
- Creator dashboard → My Tickets panel (purchased tickets)
- Organizer dashboard → Manage Tickets / Ticket Setup / My Tickets panels

## Prisma Models

TicketType
- id
- festivalId — FK
- name (e.g. "VIP Access", "General Admission")
- description
- perks — string[]
- color — `gold | blue | emerald | purple`
- sortOrder

TicketDateOption
- id
- festivalId — FK
- date
- label (e.g. "Opening Night", "Day 3")
- fromTime
- toTime
- timezone

TicketPrice
- id
- ticketTypeId — FK
- dateOptionId — FK
- price — decimal
- availability — `available | limited | sold-out`

TicketOrder
- id
- userId — FK (nullable for guest checkout — **assumption: require auth**)
- festivalId — FK
- status — `pending | confirmed | cancelled | refunded`
- subtotal / discount / total — decimal
- currency
- couponCode (nullable)
- paymentId — FK to Payment
- createdAt

TicketOrderItem
- id
- orderId — FK
- ticketTypeId — FK
- dateOptionId — FK
- quantity — int
- unitPrice — decimal

IssuedTicket
- id
- orderId — FK
- ticketTypeId — FK
- dateOptionId — FK
- attendeeName
- attendeeEmail
- qrCode (unique token)
- isUsed — boolean
- usedAt (nullable)

## API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/v1/festivals/:id/tickets` | Get ticket types and date options |
| POST | `/api/v1/tickets/orders` | Create a ticket order (initiate checkout) |
| GET | `/api/v1/tickets/orders/:id` | Get order details (receipt) |
| GET | `/api/v1/tickets/me` | Creator: list own purchased tickets |
| GET | `/api/v1/organizer/tickets` | Organizer: list all ticket orders for their festivals |
| PATCH | `/api/v1/organizer/tickets/types` | Organizer: update ticket types and prices |
| PATCH | `/api/v1/tickets/orders/:id/cancel` | Cancel an order |

## Validation (Zod)

Create order:
- `festivalId` required
- `items` array required, at least one item
- Each item: `ticketTypeId`, `dateOptionId`, `quantity` (min 1, max 10 per type)
- `attendeeDetails`: `name` and `email` required
- `couponCode` optional string

## Business Rules

- Tickets cannot be sold if `hasTickets` is false on the festival
- `sold-out` ticket types/dates cannot be added to an order
- Order total is calculated server-side; client-sent price is not trusted
- Coupon codes created by the organizer with `appliesTo: tickets | both` are valid at checkout
- Each `IssuedTicket` has a unique QR code for scanning at the event
- Ticket orders cannot be refunded directly via the platform UI in the current scope — **assumption**
- Organizer sees all orders; creator sees only their own

## Authorization

| Action | Allowed roles |
|--------|---------------|
| View ticket config | Public |
| Purchase tickets | Authenticated user (creator or organizer) |
| View own tickets | Authenticated user |
| Configure ticket types | Festival organizer (owner) |
| View all orders | Festival organizer (owner) |

## Dependencies

- `festivals` — `hasTickets` flag, festival ownership
- `payments` — payment processing for ticket orders
- `discounts` — coupon code validation

## Assumptions

- Guest checkout is not supported; authentication required to purchase
- Physical ticket delivery is out of scope; only digital QR tickets
- Ticket scanning at the venue is out of scope for this backend spec
