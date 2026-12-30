# Module: Reports

## Purpose
Analytics and reporting dashboards for both creators (submission history, spend) and organizers (revenue, submission volume, geographic distribution).

## Frontend
- Creator dashboard → Reports panel (submission trends, spend by festival, status breakdown)
- Organizer dashboard → Reports panel (revenue, submissions over time, geographic map, export)
- Creator dashboard → Dashboard panel (quick stats: total submissions, awards, selections; map of submission geography)

## Prisma Models

No dedicated models — reports are computed from existing data (`Submission`, `Payment`, `TicketOrder`).

Optional caching table for expensive aggregations:

ReportCache
- id
- userId — FK
- reportType — string
- parameters — JSON
- result — JSON
- generatedAt
- expiresAt

## API Endpoints

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/v1/creator/reports/summary` | Creator: submission stats summary |
| GET | `/api/v1/creator/reports/submissions` | Creator: submission history with filters |
| GET | `/api/v1/creator/reports/spend` | Creator: fee spend breakdown |
| GET | `/api/v1/organizer/reports/summary` | Organizer: overview (revenue, submission count, etc.) |
| GET | `/api/v1/organizer/reports/submissions` | Organizer: submissions over time |
| GET | `/api/v1/organizer/reports/revenue` | Organizer: revenue breakdown |
| GET | `/api/v1/organizer/reports/geography` | Organizer: submission origin countries |
| POST | `/api/v1/organizer/reports/export` | Organizer: export report as CSV |

## Query Parameters (shared)

- `festivalId` — filter to a specific festival (organizer)
- `dateFrom` / `dateTo` — date range filter
- `groupBy` — `day | week | month`

## Business Rules

- Creators only see their own submission and payment data
- Organizers only see data for their own festivals
- Export generates a CSV of the filtered dataset (submissions with status, fees, dates, countries)
- Summary stats (totalSubmissions, totalAwards, totalOfficialSelections) on the creator profile are derived from these reports

## Authorization

| Action | Allowed roles |
|--------|---------------|
| Creator reports | Authenticated creator |
| Organizer reports | Authenticated organizer |

## Dependencies

- `submissions` — primary data source
- `payments` — spend and revenue data
- `tickets` — ticket revenue for organizer reports

## Assumptions

- Reports are computed on-demand for moderate data volumes; caching is optional
- Geographic data is derived from submission records (festival location or creator country)
- Real-time analytics (e.g. live visitor count) are out of scope
