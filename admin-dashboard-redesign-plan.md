# Admin Dashboard redesign — real analytics, charts, action queue

## Context

The admin dashboard (`src/app/admin/components/AdminDashboardPanel.tsx`, backed by `src/app/api/v1/admin/dashboard/route.ts`) is currently just a grid of all-time cumulative stat tiles (Festivals/Users/Revenue totals) plus a plain text list of top categories — no trends, no charts, no sense of what needs attention right now. The user wants a full redesign: real graphs, easy-to-scan analytics, and something that surfaces what actually needs admin action, pulling in relevant data from across the ~34 other admin panels rather than just festivals/users/revenue.

No charting library is installed (`recharts`/`d3`/etc. — confirmed absent from `package.json` and both lockfiles). Every chart in this app so far (e.g. the ticket sell-through gauge in `OrgMyTicketsPanel.tsx`) is hand-rolled inline SVG — this redesign follows that same convention rather than adding a new dependency. Chart design follows the loaded `dataviz` skill: form chosen by the data's job first, color assigned last. For the categorical series (revenue trend's 3 sources), I validated `scripts/validate_palette.js` against the skill's own pre-validated default categorical order (blue `#2a78d6`/`#3987e5` dark, orange `#eb6834`/`#d95926`, aqua `#1baf7a`/`#199e70`) rather than force-fitting the site's brand hues — these three happen to read almost identically to the site's existing blue/amber/green anyway, so visual consistency is preserved. Everything else (single-series sparklines/bars) uses the skill's sequential blue ramp.

## Data model — no schema changes needed

Everything comes from existing tables. Confirmed fields:
- `Submission.submittedAt`, `.totalPaid` — submission-fee revenue over time
- `TicketOrder.createdAt`, `.total`, `.status` — ticket revenue over time (exclude `status: "Refunded"`)
- `Donation.createdAt`, `.amount` — donation revenue over time
- `User.createdAt`, `.creatorMembership`, `.organizerMembership` (`"free" | "pro" | "premium"`) — signups over time + membership tier distribution
- `Festival.createdAt` — festival creation over time
- `ActivityLog.summary`, `.actorName`, `.category`, `.createdAt` — ready-made human-readable feed, already populated by actions across the app (e.g. `ticket.purchase` in `src/app/api/v1/tickets/purchase/route.ts`)
- Pending-queue counts, mirroring the exact `where` clauses already used by: `src/app/api/v1/admin/verifications/pending-count/route.ts`, `src/app/api/v1/admin/url-change-requests/pending-count/route.ts`, `src/app/api/v1/admin/support/unread-count/route.ts`, plus new counts for `MarketingBooking.status = "pending"`, `DesignServiceRequest.status = "New"`, `MembershipSubscription.cancellationStatus = "Pending"`, `Feedback.status = "new"`.

Confirmed table names (`@@map`) for raw SQL: `user`, `festival`, `submission`, `ticket_order`, `donation`.

## API — rewrite `src/app/api/v1/admin/dashboard/route.ts`

Single consumer (the dashboard panel), so the response shape can change freely. Keep all existing `Promise.all` count/aggregate calls (festivals/users/submissions/revenue/topCategories — unchanged logic), and add:

1. **30-day daily trend** — five `prisma.$queryRaw` calls using `date_trunc('day', ...)` (Prisma's `groupBy` can't bucket by date truncation), one each for: submission revenue by `submittedAt`, ticket revenue by `createdAt` (excluding refunded), donation revenue by `createdAt`, new-user count by `createdAt`, new-festival count by `createdAt`. Merge into one fixed 30-entry array (zero-fill missing days) in JS — a small `bucketByDay()` helper.
2. **Week-over-week deltas** — for users/festivals/submissions: two `count()` calls each (`createdAt >= now-7d` vs `createdAt >= now-14d AND < now-7d`), `deltaPct = prev ? (last-prev)/prev*100 : (last>0?100:0)`. For gross revenue, sum the same two windows straight out of the already-fetched 30-day trend arrays — no extra queries.
3. **Membership tier distribution** — `prisma.user.groupBy({ by: ["creatorMembership"], _count: true })` and the same for `organizerMembership`.
4. **Action queue counts** — the pending-count mirrors described above, all in the same `Promise.all`.
5. **Recent activity** — `prisma.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 10, select: { summary: true, actorName: true, category: true, createdAt: true } })`.

Response shape: `{ kpis: {...with deltaPct}, festivals, users, revenue, trend: { days, submissionRevenue[], ticketRevenue[], donationRevenue[], newUsers[], newFestivals[] }, topCategories, membershipTiers: { creator, organizer }, actionQueue: {...counts}, recentActivity }`.

## Chart components — new file `src/app/admin/components/charts/AdminCharts.tsx`

Plain inline SVG, no dependency, built per the dataviz skill's mark specs (thin 2px lines, rounded data-ends, muted gridlines, legend for multi-series, a lightweight hover tooltip via mouse-position → nearest-index lookup):

- `Sparkline` — tiny single-path line for a stat tile's trend, sequential blue.
- `AreaTrendChart` — 3-series stacked/layered area chart (Submission Fees/Ticket Sales/Donations) with a legend and axis labels for the 30-day revenue trend.
- `MiniLineChart` — single-hue line chart (New Users, New Festivals), each its own chart rather than a dual-axis combo (the skill's #1 anti-pattern is dual-axis — two different-scale measures never share one chart).
- `HorizontalBarChart` — sequential single-hue bars for Top Performing Categories, replacing the current plain text list.
- `TierBar` — segmented horizontal stacked bar (part-to-whole; the skill explicitly prefers this over a pie/donut) for creator/organizer membership tier distribution — free as neutral gray, pro/premium in categorical slots.

## Redesigned `AdminDashboardPanel.tsx` layout

Top to bottom:
1. Header (unchanged).
2. **KPI row** — 4 tiles (Total Users, Total Festivals, Total Submissions, Gross Revenue), each: value, a ▲/▼ WoW % delta badge, and a `Sparkline` of its 30-day trend. Click still navigates via the existing `onNavigate` prop (unchanged pattern from the current `StatCard`).
3. **"Needs Attention" action queue** — a card listing every non-zero pending-queue item (icon + label + count badge), each row navigating to that section (`verifications`, `url-requests`, `support`, `marketing-requests`, `design-services`, `memberships`, `feedback`); an "All caught up" empty state when everything's at 0.
4. **Revenue Trend** — full-width `AreaTrendChart`, 30 days, legend, labeled "Last 30 days".
5. Two-up row: `MiniLineChart` for New Users (30d) and New Festivals (30d).
6. Two-up row: `HorizontalBarChart` for Top Performing Categories and `TierBar` × 2 for Creator/Organizer membership tiers.
7. Condensed **Details** section — the existing granular breakdown tiles (Festivals: Active/Pending/Suspended; Users: Creators/Organizers/Flagged; Submission Fees/Ticket Sales/Donations; Platform Commission + Default Rate) kept as smaller reference tiles below the charts, since the charts now carry the primary visual weight.
8. **Recent Activity** feed — last 10 `ActivityLog` entries, compact list (summary + actor + relative time).

No date-range picker (fixed "last 30 days" — a clear, honest default; the skill's filter-component guidance is skipped to keep scope contained, consistent with "don't over-engineer").

## Verification

- `tsc --noEmit` and `eslint` clean on the rewritten route, the new panel, and the new chart component file.
- Hit `/admin` (default landing section) and confirm: KPI deltas/sparklines render, revenue trend area chart shows 3 legible series with legend, the two mini line charts don't collide, the bar chart and tier bars render real (possibly all-zero, that's fine) data, the action queue shows real pending counts and each row navigates correctly via `onNavigate`, recent activity shows real `ActivityLog` rows.
- Confirm no dual-axis chart exists anywhere (the skill's #1 anti-pattern) and that every chart with ≥2 series has a legend.
- Confirm the whole panel still respects the existing `onNavigate` prop contract so sidebar navigation continues to work unchanged.

## Progress (as of writing this file)

- [x] Confirmed all pending-count `where` clauses to mirror (verifications, url-requests, support)
- [x] Confirmed all admin nav section IDs match (`verifications`, `url-requests`, `support`, `marketing-requests`, `design-services`, `memberships`, `feedback`)
- [x] Confirmed exact Prisma field names/table names for the raw SQL trend queries (`Submission.submittedAt`/`totalPaid`, `TicketOrder.createdAt`/`total`/`status`, `Donation.createdAt`/`amount`, table names `user`/`festival`/`submission`/`ticket_order`/`donation`)
- [ ] Rewrite `src/app/api/v1/admin/dashboard/route.ts`
- [ ] Build `src/app/admin/components/charts/AdminCharts.tsx`
- [ ] Redesign `src/app/admin/components/AdminDashboardPanel.tsx`
- [ ] Typecheck/lint + manual browser verification
