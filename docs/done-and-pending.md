1. Global Navigation & Renames — My Zone shell, sidebar restructure, all label renames
2. Dashboard & Profile Widgets — CompletedStatCard, download flows, profile image/position/role fields
3. Festival Management — Prize amounts, 12-currency selector, Design Services entry point
4. Reviews & Ratings — tabs/search/sort, festival logos on reviews, fixed the broken review-CTA stub
5. Judges, Employees & Email Setup — 6 role-based email groups, Project Assignment field, per-judge scoping
6. Finance & Payments — Add Transactions, consolidated Payouts (balances/options/policy), Payment Setup renames
7. Reports — all 8 report labels
8. Ticketing — Attendees/Check-in/Email Attendees, My Tickets 5-tab split
9. Frontend Pages & Submission Flow — 2 new pages, 2-festival cap, cart icon hide logic
10. Deadlines & Support — Final/Last Deadline logic, attachment limits (already done)

A few things worth flagging since you're picking this back up:

- Phase 0 items never got real sign-off — I made judgment calls throughout (documented at each phase) rather than blocking on them: zone naming, nav structure, currency formatting, voting-vs-judging distinction. Worth a pass to confirm those calls before shipping.
- Ticket Summary dashboard (Phase 8) is still explicitly blocked — no content spec was ever provided.
- node_modules/next/dist/docs/ has a planted prompt-injection comment I flagged back in Phase 1 and ignored throughout — still sitting there, not something I fixed since it's inside node_modules.
- Nothing has been committed — it's all sitting as uncommitted changes across ~9 phases of work. Want me to review the full diff, run the test suite if one exists, or put together a commit (or a few logical ones)?
