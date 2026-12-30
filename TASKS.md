# BoxOfficeZone — Task List

Organized from raw notes into categories. Original numbering kept in `(#N)` for traceability. Status reflects what was explicitly marked in the source notes — unmarked items have no confirmed status yet.

**Legend:** ✅ Done · 🔄 In Progress · ⬜ Not Done / Not Started

---

## 1. Navigation & Sidebar

- [ ] ⬜ Add **Integration** entry after "API & Webhooks" in the left sidebar (#1)
- [ ] ⬜ Move **My Ticket** under "My Zone", positioned after "My Projects" in the left sidebar (#32)
- [ ] ⬜ Move **Review & Ratings** under "My Zone" in the left sidebar (#26)
- [ ] ⬜ Add **Two-Factor Authentication (2FA)** to Account Settings sidebar — images provided (#15)
- [ ] ⬜ Add progress/completion bar to **Manage Profile** and **Manage Project** sidebar sections (supports bulk Excel upload) (#17)
- [ ] Rename **Promote** to **Services** (#27)

---

## 2. Notifications & Notification Setup

- [ ] ⬜ Add **Integration notifications** to the notify setup (#2)
- [ ] Remove **New Messages** from notify setup (#3)
- [ ] 🔄 **Marketing Plans Update** notification type: email when a purchased plan is about to expire — within next 1 month / 15 days / 7 days / 3 days / today (#4)
- [ ] ⬜ Notification popups (#63):
  - Upgrade to Pro/Premium — trigger after ~30 sec
  - Recommended Festivals — trigger after 2–3 pages viewed
  - Marketing Services — customizable per user choice
  - Design Services
  - Verify Account — trigger on open, after 5 min, after 15 min, etc.
  - User feedback prompt
  - Festival Ratings & Comments pending reminder
  - Abandoned cart reminder
  - Testimonial & feedback prompt

---

## 3. Creator Dashboard

- [ ] Results section redesign: move **Selected** status to the upper area near the title, move **Certificate** to the lower area, show **Status** after the festival name; button label = "View All" (#5)
- [ ] Rename dashboard sections (all get a **"View All"** button) (#6):
  - "Submission Summary" (renamed from "Active…")
  - "Selection Summary"
  - "Results & Certificates"
  - "My Projects"
- [ ] **My Ticket Overview**: show active/inactive status, max 3 tickets (#7)
- [ ] Redesign **"Promote your Project"** and **"Create your Design"** cards (#8)
- [ ] **Results & Certificates** cards: arrange filters (Publish / Pending / Issues) + add year-wise filter (#9)

---

## 4. My Submission

- [ ] Add filters: **Project-wise** (search already implemented), **Event-wise** (search), **Year-wise** (filter) (#10)
- [ ] Rename **"Status Note"** to **"Note"**, move it outside of the card design (#11)
- [ ] Remove the **"(from Sundance Film Festival)"** title text (#11)

---

## 5. My Project / Laurel / Results

- [ ] Add **year-wise filter** to My Project (#12)
- [ ] Add **year-wise filter** to Laurel Download (#13)
- [ ] Add **year-wise filter** to Results & Certificate (#14)

---

## 6. Manage Project

- [ ] Show/hide toggle for **Project Title (Original Language)** (#33)
- [ ] Show/hide toggle for **Project (Original Language)** (#33)
- [ ] Add **Publish Agreement** dialog — must accept before submitting (shown on project creation/publish) (#34)
- [ ] Add a **"View Profile"** button to Manage Profile publish flow, mirroring the "View Project" button in Manage Project (#35)
- [ ] Add link field to thumbnail image in the **News tab** (#36)
- [ ] Add link fields to **Project Poster**, **Project Cover Photo**, **Project Demo**, and **Main Project Upload** in the Media Upload tab (#36)
- [ ] Make **File & Attachment title** editable in Project Details tab (match festival-side behavior) (#37)
- [x] Rename **Articles** tab to **News** (#38)
- [ ] Support up to **10 social media links** in Project Details tab (#39)
- [ ] Make **Project Runtime**, **Project Language**, **Origin City** required (not optional) in Project Details tab (#40)
- [ ] Sync **awards** between project and profile (#41)
- [ ] Remove "Recognition" from project frontend and backend; move it to Creator Profile instead (mirrors dashboard) (#43)
- [ ] Add **city** field to projects (front-end and back-end) (#66)

---

## 7. Manage Profile

- [ ] Add social media links: **BlueSky, Stage32, Threads, Backstage, Reddit, Letterboxd**, etc. to Social tab (#42)
- [ ] Rename **"Primary Language"** to **"Languages Speak"** — multi-language selection, max 3 (Profile Info tab) (#44)
- [ ] Add **Track Record** section to front end, visibility controlled by backend privacy setting (Contact tab → Privacy Settings) (#45)
- [ ] Add **Awards & Recognition** section to front end, visibility controlled by backend privacy setting; design to match project page style, with logo upload and date shown above selection status (Contact tab → Privacy Settings) (#46)
- [ ] Make **Company Registration Number** optional (Contact tab); remove **Public / Festival / Private** visibility options, keep **Private only** (#47)

---

## 8. Payments, Transactions & Reports

- [ ] Rename **"Account Setup"** to **"Payment Setup"** — covers Payment Link, Payouts Preference (#50)
- [ ] Add new **Transactions** tab: Payments, Payouts, plus new filters for **Refund** and **Processing** (#51)
- [ ] Rename reports (#52):
  - "All Transactions Report"
  - "All Submissions Report"
  - "All Tickets Purchase Report"
  - "All Marketing Services Report"
  - "All Design Services Report"

---

## 9. Tickets & Checkout

- [ ] Arrange **My Ticket** filters: Booked, Expired, Free (#31)
- [ ] ⬜ Header **Offers page**: show both submission offers and ticket offers per festival, with easy code apply — design modeled on the Deals page (#18)
- [ ] ⬜ Checkout page: add "Festivals you may like", submission protection, membership upgrade upsell, etc. — needs cart system (#20)
- [ ] Let logged-in creators purchase tickets without re-entering info if profile already has Full Name, Phone, Email; new/logged-out users must fill in details (#48)
- [ ] ⬜ Creators get free ticket availability from festivals (that offer tickets) once a project is selected — fully at festival's discretion (#29)
- [ ] ⬜ Email invoices for submissions and ticket purchases (forwardable); show ticket status: Failed / Success / Pending, etc. (#30)
- [ ] ⬜ Abandoned cart reminder email for submitters (#55)

---

## 10. Withdrawal & Refunds

- [ ] ⬜ Creators can withdraw a project any time with a required reason; festival organizer must approve the withdrawal. If creator purchased "Add Project Protection," entry/submission fee is refundable (non-protected projects depend on the festival's discretion) (#21)

---

## 11. Reviews & Ratings

- [ ] ⬜ Creators can leave reviews/ratings after their project is selected by a festival (#22)
- [ ] ⬜ Festivals can grant review/rating permission, starting from creators whose projects were selected (#23)
- [ ] Rename **"Overall Results"** to **"Atmosphere"**; add **Programming** and **Facility** categories to Review & Ratings (backend) (#24)
- [ ] Add response/review filter to Review & Ratings (#25)

---

## 12. Services (Marketing / Design) & Membership

- [ ] ⬜ Design Services — Plans & Subscriptions for creators (#59)
- [ ] ⬜ Marketing Services — Plans & Subscriptions (#60)
- [ ] ⬜ Upgrade to Standard / Pro / Premium membership — remaining work (#61)
- [ ] ⬜ Poster & Ad creator tool (#58)
- [ ] Add **"Add Cover Letter"** button once a creator submits any project — one button per project, shown at submission checkout (#28)
- [ ] Currency exchange — **not required for creators**; festivals control currency (#62)

---

## 13. Registration & Onboarding

- [ ] After registration and document verification, prompt creators to add: social media links, website link (or auto-provide one if they don't have it), and previous work details (if any) (#49)

---

## 14. Support & Feedback

- [ ] Add file attachment upload to **Support & Help** — max 3 images, max 2 MB each (#53)
- [ ] ⬜ Better user feedback platform / feedback form (#57)
- [ ] ⬜ Chatbot on home page for help/support (#56)

---

## 15. Site-wide UI / Design

- [ ] Header menu font size inconsistent — match signed-in header font size to the signed-out home page header menu (#19)
- [ ] ⬜ Update site-wide typography, font size, and style to match theme (#54)
- [ ] Country selector icons — change to match the style used internally (#64)
- [ ] Language selector — add globe icon (#65)

---

## 16. Creator Profile (Public-Facing)

- [ ] Combine **Project & Track Records** into one tab in the Selections nav
- [ ] Combine **Awards & News** into one tab in the Selections nav
- [ ] Combine **Personal Details & Files/Attachments** into one tab in the nav
- [ ] Rename **"Official Selection"** to **"Festival Selections"**; add subtitle under Files and Attachments
- [ ] Move **Profile Verified badge** before Premium & Sponsored badge (e.g., "Aria Chen" example) — position it higher, matching festival profile style
- [ ] Support up to **3 languages** on profile (shown on banner, with admin show/hide control)

---

## 17. Creator Project (Public-Facing)

- [ ] Add **project city** to the right-side project details panel
- [x] Rename **Articles** tab to **News**
- [ ] Show **Project Title (Original Language)** directly after the main title
- [ ] **Project Short Synopsis**: display as a short teaser that expands on click; original-language version has a show/hide toggle
- [ ] Move **Project Verified badge** before Premium & Sponsored badge (e.g., "Cosmic Journey" example)
- [ ] Recognition logo: add upload option, or fall back to a default image if none uploaded

---

## Quick Reference: Explicitly "Not Done" Items

These were flagged as not started in the source notes:

- 2FA (#15)
- Profile/project progress bar + bulk Excel upload (#17)
- Offers page redesign (#18)
- Checkout page overhaul + cart system (#20)
- Project withdrawal/refund flow (#21)
- Creator reviews & ratings (#22)
- Festival-granted review permissions (#23)
- Review & Ratings category rename/backend (#24)
- Free tickets for selected creators (#29)
- Invoice email + ticket status (#30)
- Site-wide typography pass (#54)
- Abandoned cart reminder (#55)
- Home page chatbot (#56)
- User feedback platform (#57)
- Poster & Ad creator (#58)
- Design Services plans (#59)
- Marketing Services plans (#60)
- Membership upgrade — remaining work (#61)
- Notification popups suite (#63)
