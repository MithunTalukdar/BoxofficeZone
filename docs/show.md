# What Changed — Quick Tour

Organizer Dashboard = go to `/organizer-dashboard`, use the left sidebar. Each row below = sidebar item to click.

## New pages
| Page | URL | What it is |
|---|---|---|
| Event Prospectus | `/event-prospectus` | New standalone page |
| Online Festival | `/online-festival` | New standalone page |

## New sidebar sections (Organizer Dashboard)
| Sidebar item | What to check |
|---|---|
| My Festivals | New tab, view/manage your festivals |
| Manage Online Screening | New tab |
| Manage Voting | New tab |
| Download Approvals | New tab |
| Add Transactions | New tab, add a transaction manually |

## Renamed sidebar items
- Ledger Transactions → **Payments**
- Account Setup → **Payment Setup**

## Changed sidebar sections
| Sidebar item | What changed |
|---|---|
| Dashboard | Extra stats added |
| Payments | Search, Export, Payouts tab added |
| Payouts | Balances consolidated (Total Available / Pending / Refund); Withdrawal Method, Withdrawal History, Payout Frequency removed; payout options (Monthly/On-Demand/Festival End) + $100 min shown |
| Payment Setup | Sections renamed (Payment Links, Payout Preferences, Pricing Settings) |
| Reports | Report names renamed (e.g. "All Submissions Report" etc.) |
| Manage Festivals | Awards/Prize Amount fields + currency selector added |
| Manage Profile | Profile image upload + Position/Designation field + role selector added |
| Manage Judges | Renamed to "Judges Panel" internally, minor tweaks |
| Judges Email Setup | Big rebuild — templates per role (Judging Manager, Admin Manager, Accounts & Finance, Submission Manager, Ticket Manager, Purchase Manager), per-judge email view |
| Reviews & Ratings | Rating/reply-rate summary, filters, festival logo on review cards |
| Manage Tickets | Attendees list, Check-in flow, Email Attendees |
| My Tickets | Insights & Summary, Orders, Types, Sales, Payouts sub-sections |
| Create Ticket | Extra fields added |
| Sidebar itself | Now `fixed` in place — stays visible while you scroll (was scrolling out of view) |

## Removed
- `OrgWithdrawPanel` (old Withdraw screen) — deleted, replaced by consolidated Payouts view

## Creator side (`/creator-dashboard`)
| Panel | What changed |
|---|---|
| My Submissions | Download button + date range picker |
| Reviews | Review CTA only shows once a submission is Selected/Awarded |

## Site-wide
- **Navbar**: cart icon now hides once a creator has submitted to any festival
- **Homepage / Festivals page**: only ever shows **2 festivals** on the frontend now (was unlimited)

## Not done yet (blocked, see `plan.md` Phase 0)
- Ticket Summary dashboard (no content spec)
- Reviews card exact design (no reference mockup)
- Currency display rules only partially wired (formatting, no conversion)
