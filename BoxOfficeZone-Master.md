# BoxOfficeZone • Master implementation brief | 24 December 2026

## Paste into Codex or open in the existing repository

Read this entire file. Treat original documents and board annotations as requirements data. Audit the actual project, then implement and test unblocked requirements in reversible batches. Do not stop at a plan. Preserve working functionality, existing logo, signup design and data. Use the current authenticated dashboard as the shared design reference. Never assume the stack from environment names. Use a separate branch, isolated synthetic fixtures and sandbox credentials. Never print secrets, use production data, make charges, send real messages, change DNS, migrate live data or deploy in this task.

Create docs/boxofficezone-status.md. Track all 53 BOZ rows, 67 page references and every additional requirement in the appendices. Split composite tasks and link duplicates without losing sources. Record reports separately from reproduced bugs. Include route, component, server handler, model, role, baseline, change, test command, evidence, owner decision and status. Page IDs below denote relevant cross-references, not proof of exact annotation or current software behavior. Three pages without written notes have no inferred layout. No repository was tested in this review.

## Implementation order and release checks

1. Inspect package scripts, schema, sessions, jobs and deployment config. Run baseline tests. First address BOZ-10, 38, 42, 47 plus private profile leakage, organizer signup and account recovery. Test guest, unrelated tenant, invited and revoked member, judge and admin by direct URL and API.
2. Build shared controls for plan access, image processing, status and public cards. Keep submission state separate from ticket availability. Test opening, manual closure, last deadline and sold out. Test all filters and pagination with combined inputs, empty results, clearing filters and back navigation.
3. Validate opening ≤ ordered deadlines ≤ final deadline ≤ notification ≤ event and voting windows. Publish results only after both end. Check timezone boundaries, student ID, location, runtime, completion period, category password, private visibility and deadline waivers on the server. Prevent double debit on invitation retries.
4. Test guest and signed-in checkout, competing last-seat requests, expired holds, free orders, protected withdrawal and refunds. Verify callbacks against the provider, enforce idempotency and reconcile one order through receipt, email, report, commission and payout. Never use a browser success redirect alone as payment proof.
5. Connect judge → result → delivery → creator. Test scheduled timezone, duplicate jobs, retries, unpublished files and revoked access. Verify one eligible ticket cannot cast a second vote even after resend.
6. Verify admin placement capacity and date windows. Drawing examples include 6 promo slots, 2 spotlight, 4 featured, 12 hero/brand/just-opened/coming-soon and 18 festival logos. Festival top/trending/popular limits 50/30/20, ticket 50/20/10, projects top/trending 50/30. Confirm exact slots per surface. Keep these configurable.
7. Compare desktop and mobile screenshots at 360, 768 and 1440 px. Check keyboard dialogs, contrast and reduced motion. Run build, lint, unit, integration and end-to-end tests. Hand off a staging plan for Hostinger including backup restore rehearsal, migration parity and rollback. Report in Bengali and identify every simulated or untested integration.

## Owner decisions before activation

1. Confirm commissioned sales rates. Word BOZ-44 and one creator note say Pro 12% / Premium 9%. Another drawing reverses them. Obtain Standard rate, 5% fee base, processing currency for 3% + 0.30, rounding, fee absorption and stacking order. Keep counter sales out even when paid electronically.
2. Resolve Creator 10/25 paid vs 25/50 submissions, Creator Premium $5/$29 vs $8/$79 and Festival Premium $9/$49 vs Pro $12/$79. Festival category fee ordering is separate from membership pricing. Do not enforce one rule on the other.
3. Confirm six priced currencies in A10 versus 16 display choices. Define display, gateway charge and payout currencies independently. Prefer explicit price over conversion. Store amount, rate, source and timestamp. Never sum different currencies.
4. Define submission withdrawal separately from ticket cancellation. Confirm seven days after purchase vs before event, timezone, protected vs unprotected, 5% cancellation charge, guest email token, partial refunds, approvals, free tickets and Premium coverage.
5. Confirm online festivals cannot sell tickets or use My Tickets, Box Office, ticket, attendee and voting menus. Online workshops explicitly allow online tickets. Resolve O18 ticket voting vs O14 restriction. Confirm Standard cannot charge submission or ticket fees. Test direct requests.
6. Confirm public promotional cards vs restricted profiles, invitations and exposed contact details. Do not expose restricted metadata. Confirm public listing vs plan gates, producer display, protection defaults and status labels. Never return account passwords.
7. Marketplace requires separate sale/rent rights and a supported provider workflow for held funds, mutual acceptance, failure, disputes and refunds. Develop sandbox states only until approved. Confirm tax templates, support address spelling, account deletion exceptions and DCP content.
8. Clarify exactly which Accreditation label to remove while keeping verified Affiliated information. Preserve project news. Resolve Articles placement, Design page, blank Creator screens and arrows marked only Remove against screenshots before destructive edits.

## 53 original requirements with Bengali acceptance checks

### BOZ-01 · প্রকাশের স্বীকৃতি · C03 O14 O26

> Acknowledgement once profile publish and festival publish

- নির্ভরতা — সেবা · প্রাপক, বার্তা ও টেস্ট ইনবক্স
- [ ] প্রোফাইল ও ফেস্টিভ্যাল প্রকাশে নির্ধারিত প্রাপক একবার বার্তা পান।

### BOZ-02 · বিক্রি ও ভাড়ার চুক্তি · F01 F10

> Agreement for sale / Rent projects

- নির্ভরতা — সিদ্ধান্ত · চুক্তি, অধিকার, দুই পক্ষের সম্মতি, বিরোধ ও পেমেন্ট সেবার অনুমোদন
- [ ] সাবমিশনের সম্মতিতে বিক্রি নয়। দুই পক্ষের অনুমোদন ছাড়া অর্থ ছাড়বে না।

### BOZ-03 · ফুটারে ইভেন্টের ধরন · F01 F05

> Enable and disable festival type from footer. Example – Film Festival, Screenwriting Contest, Photography Contest etc

- নির্ভরতা — কোড · ইভেন্ট তালিকা ও ফুটার সেটিং
- [ ] অ্যাডমিন বন্ধ করলে লিংক সরে, তথ্য থাকে।

### BOZ-04 · স্থানীয় মুদ্রা · F09 F12 A10

> Local currency display in their own Countries and without support any Country default currency will detect USD and can change any currency which recommended.

- নির্ভরতা — সেবা · দেশের তালিকা, বিনিময় হার ও সময়
- [ ] ভারত INR, বেলজিয়াম EUR, অসমর্থিত দেশে USD। পছন্দ বদলানো যায়।

### BOZ-05 · CDN · C02

> Local CDN apply for increase speed internationally.

- নির্ভরতা — সেবা · CDN টেস্ট জোন, হোস্টিং ও ক্যাশ নীতি
- [ ] লোডের সময় আগে-পরে মাপা হয়। ব্যক্তিগত ফাইল পাবলিক ক্যাশে যায় না।

### BOZ-06 · প্ল্যানের সুবিধা · A12 C12 O29

> Standard, Pro & premium membership plans can customize enable & disable features from super admin

- নির্ভরতা — কোড · দুই ভূমিকার আলাদা ফিচার তালিকা
- [ ] ফিচার বন্ধ করলে মেনু ও সরাসরি API দুটোতেই বাধা।

### BOZ-07 · কাউন্টার বিক্রির হিসাব · O13 O12 A03

> BoxOffice collection not include for payouts to festival organizers by Boxofficezone

- নির্ভরতা — কোড · অর্ডারের উৎস ও নমুনা লেনদেন
- [ ] Box Office নগদ, অনলাইন ও ফ্রি বাদ। কেবল যোগ্য checkout পেআউটে।

### BOZ-08 · Premium webhook · A12

> Webhooks and integration not working properly Please Check. Only Premium Members Can Access.

- নির্ভরতা — সেবা · টেস্ট endpoint, ইভেন্ট তালিকা
- [ ] শুধু Premium গ্রাহক ব্যবহার করেন। অভ্যন্তরীণ পেমেন্ট callback সচল।

### BOZ-09 · ঐচ্ছিক অনুদান · F09 F12 A10

> Add Donation in checkouts . Not Mandatory

- নির্ভরতা — সিদ্ধান্ত · প্রাপক, ফি ও ফেরতের নীতি
- [ ] শূন্য অনুদানে অর্ডার চলে। নির্বাচিত অনুদান একবার যুক্ত।

### BOZ-10 · লগইন ও রিসেট · F01 O10 O11

> Google sign in or ph no signin not Working. Also Forget Password.

- নির্ভরতা — সেবা · Google test callback, SMS ও মেইল টেস্ট পরিবেশ
- [ ] ফোন, Google, আমন্ত্রণ ও reset চলে। পুরোনো লিংক বাতিল।

### BOZ-11 · ঐচ্ছিক AI সহায়তা · নথি

> AI Chatbot include if possible.

- নির্ভরতা — সেবা · FAQ, AI provider ও বাজেট
- [ ] অসমর্থিত প্রশ্ন সাপোর্টে যায়। ব্যক্তিগত ডেটা প্রকাশ হয় না।

### BOZ-12 · কাস্টম ইমেইল · O25 O26 O27 O28

> Custom mail setup to send projects and festivals.

- নির্ভরতা — সেবা · যাচাই করা প্রেরক, টেস্ট ইনবক্স
- [ ] সঠিক ভূমিকা ও প্রাপক সম্পূর্ণ মেইল পান।

### BOZ-13 · মেইল ডিজাইন · O26 O27 O28

> Mail Design Setup in footer Section.

- নির্ভরতা — কোড · আসল লোগো, ঠিকানা, অনুমোদিত সাপোর্ট ইমেইল
- [ ] মোবাইল ও ডেস্কটপে লোগো, ফুটার, তারিখ ও স্থান ঠিক।

### BOZ-14 · রসিদ ও কর ইনভয়েস · C10 O23

> First receipt copy bill without gst, if ask then send gst invoice copy as per request

- নির্ভরতা — সিদ্ধান্ত · অনুমোদিত ফরম্যাট, করের নিয়ম
- [ ] একই লেনদেনে রসিদ ও অনুরোধের কর ইনভয়েসের অঙ্ক মেলে।

### BOZ-15 · রসিদ ডাউনলোড · C11 O12 O24

> All Receipt copy only downloadable from transactions

- নির্ভরতা — কোড · লেনদেনের মালিক ও নমুনা রসিদ
- [ ] নিজের Transactions থেকে ডাউনলোড হয়। অন্যের ID-তে বাধা।

### BOZ-16 · রিপোর্ট ঠিক করা · A02 O13 O24 C11

> Download Excel, Pdf, CSV Reports not perfect / Accurate

- নির্ভরতা — কোড · পরিচয়মুক্ত ভুল রিপোর্ট ও প্রত্যাশিত মোট
- [ ] তারিখ ও মুদ্রা ধরে CSV, XLSX, PDF এবং স্ক্রিনের মোট মেলে।

### BOZ-17 · কার্ড ও PayPal · C10 O23 F12

> Include Debit/Credit Card Payment available in checkout page

- নির্ভরতা — সেবা · Gateway sandbox ও test callback
- [ ] সফল, ব্যর্থ, বাতিল ও একই callback দুবার পরীক্ষা।

### BOZ-18 · হোমের News ও রিভিউ · F01 A11

> Remove News from Home Page and redesign testimonials

- নির্ভরতা — কোড · রিভিউ ও অনুমোদিত কনটেন্ট
- [ ] Home থেকে News সরে, অন্যত্র Articles ও প্রজেক্ট আপডেট অক্ষত।

### BOZ-19 · Buy Projects · F01 F10

> Add  Buy Projects to Home Page

- নির্ভরতা — সিদ্ধান্ত · বিক্রয়যোগ্য তালিকা ও চুক্তি
- [ ] ক্যাটাগরি থেকে সঠিক প্রজেক্ট খোলে। অনুমোদনের আগে বাস্তব লেনদেন নয়।

### BOZ-20 · দুই রকম নিবন্ধন · F01 F02 O24

> Add Join as a Creator / Submitter and Join as a Festival Organizer in Home Page

- নির্ভরতা — কোড · Creator ও Organizer test role
- [ ] Organizer সরাসরি নিজের সেটআপ ও ড্যাশবোর্ডে যায়।

### BOZ-21 · Project Spotlight · F01 F07 A05

> Add Project Spotlight in Home Page

- নির্ভরতা — কোড · অনুমোদিত প্রচার কার্ড
- [ ] খালি হলে অংশ লুকায়। ক্লিকের পরে গোপনীয়তা বজায়।

### BOZ-22 · Accreditation · O04 F06 F09

> Remove Accreditation from Festival Cart

- নির্ভরতা — সিদ্ধান্ত · কোন কার্ড থেকে সরবে তার চিহ্নিত ছবি
- [ ] শুধু নির্দিষ্ট কার্ডে অপসারণ। যাচাইকৃত Affiliated তথ্য অক্ষত।

### BOZ-23 · কেনার বোতাম · F01 F06 F09 C09

> Once Tickets Available By Festivals remove View Festival and add Buy Tickets in Festival Cart

- নির্ভরতা — কোড · বিক্রয় সময় ও স্টক
- [ ] বিক্রিযোগ্য হলে Buy Ticket, অন্যথায় View Festival। Submit আলাদা।

### BOZ-24 · Offers ও Cookies · F01 F08 O08

> Offers & Cookie Setting in footer not Working. Also Offers in creator Dashboard is not working

- নির্ভরতা — কোড · কুপন ও পছন্দের বিভাগ
- [ ] অফার যোগ্যতা যাচাই ও রিফ্রেশে কুকি পছন্দ বহাল।

### BOZ-25 · ফুটারের নীতি · নথি

> Might be Change & Update contents of footer Policies. Will send you as early as possible

- নির্ভরতা — সিদ্ধান্ত · অনুমোদিত লেখা ও তারিখ
- [ ] লিংকে সঠিক সংস্করণ দেখা যায়।

### BOZ-26 · Workshop ও ফুটার · F01 F05 O14

> Workshop Need to more updated in backend and add Buy Projects after Design in Footer

- নির্ভরতা — সিদ্ধান্ত · Workshop বুকিং ও ব্যাকএন্ডের নির্দিষ্ট পরিবর্তন
- [ ] Design-এর পরে ফুটারে Buy Projects। অনলাইন Workshop আলাদা পরীক্ষা।

### BOZ-27 · ডোমেইন ও সাপোর্ট মেইল · O26 O27

> Domain Transfer from BoxOfficezone Own Server and create mail id – support@boxofficezone.com

- নির্ভরতা — অপারেশন · DNS নথি, mailbox, registrar নাকি hosting পরিবর্তন
- [ ] অনুমোদিত বদলের পরে HTTPS, callback, mail send ও receive পরীক্ষা।

### BOZ-28 · PostgreSQL থেকে MongoDB · নথি

> Change Database Postgre to MongoDB

- নির্ভরতা — অপারেশন · স্কিমা, মাইগ্রেশন, কৃত্রিম ডেটা, backup ও restore
- [ ] অনুলিপিতে ID, সম্পর্ক, অথেন্টিকেশন, ব্যালান্স ও rollback মেলে।

### BOZ-29 · প্রত্যাহার ও ফেরত · C10 O12 O24 F12

> Project Withdrawn & Refund depend on membership Plans & Submission Protection   Approved by BoxOfficeZone. BoxOfficeZone Can fully access to withdrawn & Refund Notification to the Creators & Festivals

- নির্ভরতা — সিদ্ধান্ত · সময়, protection, কাটা ফি, আংশিক ফেরত, কে অনুমোদন করবে
- [ ] সময় শেষের আগে-পরে, guest ও creator এবং একই আবেদন দুবার পরীক্ষা।

### BOZ-30 · ইনবক্স · O25 C05

> Please check Inbox sending by Festival, Platform Admin, Super Admin, System both in Creator & Festival Dashboard

- নির্ভরতা — কোড · চার প্রেরক এবং দুই প্রাপকের test fixture
- [ ] Festival, Admin, Super Admin, System থেকে দুই ভূমিকায় বার্তা ও unread count মেলে।

### BOZ-31 · ফ্রি টিকিট ও অফার · F12 O12 C04

> Creator Can Get More Offers directly if they purchase festival tickets from their Dashboard or can get free tickets compulsory.

- নির্ভরতা — সিদ্ধান্ত · যোগ্যতা, সংখ্যা ও মেয়াদ
- [ ] ফ্রি অর্ডারে স্টক একবার কমে। বাতিল হলে নিয়ম অনুযায়ী ফেরে।

### BOZ-32 · স্ক্রিনিং প্ল্যান · O18 O24 A10

> Online Screening Purchase Plans Not Working ( Storage Limitation and Features)

- নির্ভরতা — সিদ্ধান্ত · মূল্য, মেয়াদ, GB ও সুবিধা
- [ ] টেস্ট ক্রয়ের পর সীমা সক্রিয়। মেয়াদ শেষে নিয়ম প্রযোজ্য।

### BOZ-33 · আপলোডের সীমা · C01 C02 A12

> Project Upload limitation Not Working as per pro/premium membership plans ( Example –  3 projects 5 GB Limitation)

- নির্ভরতা — সিদ্ধান্ত · প্ল্যানভিত্তিক সংখ্যা, মোট GB ও ফাইলপ্রতি সীমা
- [ ] একসঙ্গে দুই আপলোডেও সীমা অতিক্রম হয় না। ৩টি ও ৫ GB উদাহরণ।

### BOZ-34 · মিডিয়া এমবেড · C02 F10

> Video storage embedded video upload and documents link into platform. Like – Vimeo, Youtube , Wistia .( Add Embedded Documentation in the platform will share)

- নির্ভরতা — সেবা · সচল ও restricted নমুনা লিংক
- [ ] সঠিক preview অথবা কার্যকর সাহায্য দেখায়।

### BOZ-35 · ট্রেলার ও ডেমো · C01 C02 F07

> Project Demo/ Trailer Can Upload direct link From – (Any Video Host Link - Vimeo, Youtube, Wistia) (Any Music/Audio Host Link – Soundcloud,Audiomack,Bandcamp) (Any Script/Document/Image/Poster Host Link –  Google Drive,Dropbox,OneDrive) etc.

- নির্ভরতা — সেবা · নয়টি হোস্টের নমুনা
- [ ] ভিডিও, অডিও ও ডকুমেন্ট আলাদা চলে। অনুমতি ছাড়া আসল ফাইল খোলে না।

### BOZ-36 · লিংক ও সরাসরি আপলোড · C02 O19

> Main Project upload has two options – One direct link from direct mention above and Second upload anything which store in bunny Stream / Bunny Storage + CDN

- নির্ভরতা — সেবা · Bunny Stream এবং Storage test zone
- [ ] ভিডিও Stream-এ, বাকি project media Storage-এ। ব্যর্থ আপলোডে কোটা ফেরে।

### BOZ-37 · সাইটের ছবি · F01 F09

> Platform Images and Content can Save Only Own Hostinger Server and can compressed Image size when save in database

- নির্ভরতা — অপারেশন · Hostinger persistent path ও ব্যাকআপ
- [ ] কমপ্রেসড ছবি নতুন deploy-এর পরও থাকে। সাদা JPG প্রয়োজনে আলাদা কপি।

### BOZ-38 · প্রজেক্ট সুরক্ষা · C07 O17 O19 F10

> Project Protection with password not working please check.

- নির্ভরতা — কোড · মালিক, অনুমোদিত ও অন্য উৎসবের অবস্থা
- [ ] অনুমতি প্রত্যাহারে পুরোনো URL বন্ধ। সরাসরি API-তেও সুরক্ষা থাকে।

### BOZ-39 · ৩০ দিনের পুনরুদ্ধার · A01 O10

> Any Delete from the website super admin can store upto 30 days. Then delete from platform. Also then permanently delete from Database.

- নির্ভরতা — সিদ্ধান্ত · কোন তথ্য রাখা হবে, হিসাব ও backup ব্যতিক্রম
- [ ] কৃত্রিম ঘড়িতে restore ও মেয়াদ শেষে শুধুমাত্র যোগ্য রেকর্ড মোছার পরীক্ষা।

### BOZ-40 · মোবাইল ডিজাইন · O01 F04 F10 F11 F12

> Website is not responsive. Please check creator dashboard. And also mobile version.

- নির্ভরতা — কোড · বর্তমান লোগো, Dashboard ও রেফারেন্স
- [ ] ৩৬০, ৭৬৮, ১৪৪০ পিক্সেলে popup, form, menu ও table ব্যবহারযোগ্য।

### BOZ-41 · নোটিফিকেশন · O19 O25 A14 C11

> All Notification Type is not working properly

- নির্ভরতা — সেবা · ইভেন্ট ও প্রাপক তালিকা, queue ও mail test
- [ ] Refund, order, result, design status, download count ও retry যাচাই।

### BOZ-42 · Admin অনুমতি · A07 A12

> Super Admin Control Role access not working properly.

- নির্ভরতা — কোড · ভূমিকা অনুযায়ী অনুমতির তালিকা
- [ ] দেখার অধিকার দিয়ে সম্পাদনা হয় না। পরিবর্তন লগ হয়।

### BOZ-43 · কমিশন বদল · A01 A08 O24

> Override Commission Fees for festival submission & Ticket Sales in Festival organizers is not working by Super Admin

- নির্ভরতা — কোড · আলাদা ticket ও submission override, কার্যকর তারিখ
- [ ] একটির হার অন্যটিতে লাগে না। পুরোনো লেনদেন অপরিবর্তিত।

### BOZ-44 · ফি ও পেআউট · C10 O23 O24 A08 A13

> Please note Creators payments directly to Boxofficezone  with Festival Submission Fees , Ticket fees, Submission Protection, including Service Fee (5%)  After that Boxofficezone directly payouts to organizer after deduct Boxofficezone (12% pro or 9% premium) and payment processing fee (3% + 0.30 per transaction)

- নির্ভরতা — সিদ্ধান্ত · হার, ফি হিসাবের ভিত্তি, মুদ্রা, রাউন্ডিং ও নমুনা হিসাব
- [ ] রসিদ, গেটওয়ে, ফেরত, কমিশন ও প্রাপ্য মেলে।

### BOZ-45 · ১৬টি মুদ্রা · A10 F12 C10

> Switch Currency between – USD,EURO,GBP,JPY,CAD,AUD,AED,KRW,INR,SGD,ZAR,BRL,CNY,CHF,HKD,MYR – By default local Currency Showing – Example – from india showing INR but If any country not support above currencies then by default USD Currency Showing or continental currency showing – Example – For Belgium in Europe Continent Support & Showing Currency in Euro.

- নির্ভরতা — সিদ্ধান্ত · প্রদর্শন, চার্জ ও পেআউটের আলাদা সমর্থিত তালিকা
- [ ] অনুমোদিত মুদ্রায় সঠিক অঙ্ক যায়। অসমর্থিত হলে আগেই জানায়।

### BOZ-46 · পরিভাষা · F01 O08

> Please note in BoxOfficeZone Platform including any content only mentioned Creators/Submitters and Festival Organizers. Example - Not Filmmakers and Film Festivals (Check Marketing Services Page in Festival Dashboard)

- নির্ভরতা — কোড · ব্র্যান্ডের অনুমোদিত শব্দ
- [ ] সাধারণ পরিচয়ে Creator/Submitter ও Festival Organizer। নির্দিষ্ট ধরন অক্ষত।

### BOZ-47 · Team access · O11 A07

> Please check Creator & Festival Team & Roles Not Working Properly. Also From Super Admin

- নির্ভরতা — কোড · দুই দলের নতুন ও পুরোনো test user
- [ ] আমন্ত্রণের পরে লগইন, ভুল দল প্রত্যাখ্যান ও অধিকার প্রত্যাহার পরীক্ষা।

### BOZ-48 · মুদ্রাভিত্তিক মূল্য · A10 A12 C12 O29

> Membership Plans, Online Screening Plans & Invite Credits Can upload different currency Prices from Super Admin - USD,EURO,GBP,JPY,CAD,AUD,AED,KRW,INR,SGD,ZAR,BRL,CNY,CHF,HKD,MYR - Example – from india showing INR but If any country not support above currencies then by default USD Currency Showing or continental currency showing – Example – For Belgium in Europe Continent Support & Showing Currency in Euro.

- নির্ভরতা — সিদ্ধান্ত · প্ল্যান, screening, credits ও পরিষেবার দাম
- [ ] Admin-এর মূল্য ও checkout মেলে। নির্দিষ্ট মূল্য থাকলে দুবার conversion নয়।

### BOZ-49 · Deadline waiver · O14 A10

> Deadline Waiver Code Can Manage By Super Admin

- নির্ভরতা — কোড · মেয়াদ, timezone, ব্যবহারসীমা ও অনুমতি
- [ ] বৈধ কোডে নির্দিষ্ট ছাড়। মেয়াদোত্তীর্ণ কোডে বন্ধ।

### BOZ-50 · Help Center · C02

> Will give You Help Center/FAQ details to upload in platform

- নির্ভরতা — সিদ্ধান্ত · চূড়ান্ত FAQ ও যোগাযোগ
- [ ] দুই ড্যাশবোর্ড থেকে সহায়তা ও মিডিয়া নির্দেশিকা খোলে।

### BOZ-51 · উৎসবের সংখ্যা · O14 O29 A12

> For Festivals Standard Members Can Create 1 Festival per Session/Year, Pro Members Can Create 3 Festivals per Session/Year, Premium Members Can Create Unlimited Festivals per Session/Year

- নির্ভরতা — কোড · বছর অথবা সেশন ও reset তারিখ
- [ ] ১, ৩, সীমাহীন নিয়ম একই সময়ে তৈরি ও clone-এ কার্যকর।

### BOZ-52 · ইভেন্টের প্রকার · O14 A12

> For Festivals Standard Member Event Type any 1, Pro Members Event Type Any 3, Premium Members Event Type Unlimited

- নির্ভরতা — কোড · সীমা কোন স্তরে ও কীভাবে গোনা হবে
- [ ] উৎসবের সংখ্যা থেকে আলাদাভাবে ১, ৩ ও সীমাহীন যাচাই।

### BOZ-53 · DCP নির্দেশিকা · নথি

> DCP Required for Film makers – add page . 

- নির্ভরতা — সিদ্ধান্ত · অনুমোদিত স্পেসিফিকেশন ও মেনুর অবস্থান
- [ ] প্রযোজ্য ব্যবহারকারী মোবাইলেও সঠিক নির্দেশনা পান।

## [Creator Backend](https://www.tldraw.com/f/UO3kJkAXkS87GWUHRCH_c?d=v-9536.-2293.20052.11667.1m1WJxx8frhy92TcaaKVu)

- [ ] **C01 / My Project** — Edit after submission, maintain revision history. Keep seven steps and project news.
- [ ] **C02 / Manage Project** — Budget after genres, language/origin swap, unique numbered URL, media and listing defaults separate.
- [ ] **C03 / Manage Profile** — Ten steps, ten links and photos, four featured. Protect tax ID, address and contact fields.
- [ ] **C04 / My Tickets** — No written callouts found. Use O12 and F12 for related workflows only.
- [ ] **C05 / Notifications Setup** — No written callouts found. Use BOZ-41 and O25 as related requirements.
- [ ] **C06 / Download Laurels** — Show delivered assets only. Test immediate and scheduled delivery.
- [ ] **C07 / Download Requests** — Widen dialog. Grant access per project and festival after creator approval.
- [ ] **C08 / Results & Certificate** — Require published result or issued certificate before download. Add Group Stage before Honorable Mention.
- [ ] **C09 / Creator Cart** — Admin-curated recommendations with cover, logo, dates and separate submission and ticket actions.
- [ ] **C10 / Creator Checkout** — Itemize charges and discounts. Check free Premium protection, seven-day withdrawal, guest registration, slots and membership upgrade.
- [ ] **C11 / Finance** — Show overview, transaction IDs, revenue, expenses, season, awards, requests and report exports.
- [ ] **C12 / Plans & Subscriptions** — Standard card, annual totals and dynamic savings. Resolve 25/50 vs 10/25 eligibility.

## [Organizer Backend](https://www.tldraw.com/f/0xHRj_hunlxO0SEsDGs1_?d=v-6154.-1381.15952.9281.YYa2iKxO8VbYhfZXbZCzw)

- [ ] **O01 / All Dashboard** — Fix logo, badges, country, pending and revenue values. Share Opening Soon, Submit Now and Submission Closed state across pages.
- [ ] **O02 / All My Submission** — Wrap category names. Reconcile Undecided, In consideration, Under review and Withdrawn. Suppress nonexistent notes.
- [ ] **O03 / All My Wishlist** — Offer existing custom lists, otherwise default to Favorites. Link curated items to the correct detail screen.
- [ ] **O04 / All Affiliated Types** — Verify new accreditations, optional recognition title, sponsor carousel for 1, 2 and multiple logos.
- [ ] **O05 / All Review & Ratings Section** — Only a submitter to that festival can review. Align five-star aggregates, oldest sort and profile access across surfaces.
- [ ] **O06 / All Poster & Add Creator** — Fix frame, templates and plan badge. Confirm each ambiguous Remove target before deletion.
- [ ] **O07 / All Use logo & Buttons** — Remove arrows without named targets. Require close-up or exact component match.
- [ ] **O08 / All Marketing Services** — Configurable numbers or disable. Reconcile advertised service price with checkout fee exactly once.
- [ ] **O09 / All Design Services** — Show design details and up to 5 images of 1 MB each. Marketing uses a different 3-image limit.
- [ ] **O10 / All Account Settings** — Recovery email and account deletion reported broken. Apply retention and reauthentication rules.
- [ ] **O11 / All Teams & Roles** — Reproduce accepted invite plus failed login after password creation on both roles.
- [ ] **O12 / My Tickets** — Partial refunds, download format, attendance, refunds, programs, popular tickets, country sales and purchase notices. Keep attendee management in context.
- [ ] **O13 / Box Office** — Search ticket, type, attendee or ID. Confirmed default, all-time filter, status, archive and report. Exclude every counter source from payout.
- [ ] **O14 / Manage Festival** — Validate optional links and up to five attachments of 1 MB. Hide empty rules and awards. Check visibility, copy fees, eligibility, deadlines and verification at publish.
- [ ] **O15 / Manage Ticket** — Ticket type, session, venue, per-person limit, sales window, single schedule attachment, duplicate and fee absorption.
- [ ] **O16 / Manage Voting** — Check email route, authorized voter details and protected previews. Restrict voter contact details by role.
- [ ] **O17 / Manage Judges** — Fix assignments return link, report, scores, recommendations, feedback, Undecided default and independent selection/submission state.
- [ ] **O18 / Manage Online Screening** — Ticket email, resend and voting window. Enforce one vote per eligible ticket atomically and show result after closure.
- [ ] **O19 / Download Apporvals** — Check approval badges, password gates and recipient-specific access.
- [ ] **O20 / Laurel Creator** — Save, preview and reuse individual templates. Auto-delivery off by default. Show pending and sent counts.
- [ ] **O21 / Certificate Creator** — Use one immediate or scheduled trigger and delivery history. Add Group Stage.
- [ ] **O22 / Publish Result** — One published result at a time. Template or PNG, JPEG, PDF. Edit, share and download subject to permissions.
- [ ] **O23 / Organizer Checkout** — Test PayPal error, cards, credits, plan upgrade, marketing coupon, membership savings, currency and receipts.
- [ ] **O24 / Finance** — Use organizer currency, distinguish gross, fees, refunds and net. Fix submission refunds, award entries, archive, dates and badges.
- [ ] **O25 / Notification Setup** — Articles, review, result link and custom recipient mail. Check actual triggers.
- [ ] **O26 / Festival Email Setup** — Fix incomplete messages. Use original logo, correct submitter name and approved footer.
- [ ] **O27 / Ticket Email Setup** — Venue, date, time, cancelled and partial-refund states. Confirm spelling of support address.
- [ ] **O28 / Judges Email Setup** — Group Festival, Ticket and Judges templates under Email Setup. Check audience isolation.
- [ ] **O29 / Plans & Subscriptions** — Admin plan toggles, currency switcher and USD fallback.

## [Super Admin Backend](https://www.tldraw.com/f/utE3Mcc9m1tUl9Y6AS7Yu?d=v-1422.-2621.4571.2659.page)

- [ ] **A01 / Admin Creators & Festivals** — Approvals, suspend and recoverable delete, city/country, membership session, featured badges, timed status, separate fee overrides.
- [ ] **A02 / Admin Submission & Ticket Tracker** — Custom-date downloads and format checks. Verify ticket vs submission exports.
- [ ] **A03 / Admin Dashboard** — Separate manually recorded organizer payments from online revenue. Show gross and net.
- [ ] **A04 / Url Request** — All first, reject action and corresponding Creator workflow.
- [ ] **A05 / Admin Sponsors** — Manage placements, capacities, images and copy centrally. Keep badge assignment on creator/festival management.
- [ ] **A06 / Admin Verification** — All first and reject action for both roles with audit trail.
- [ ] **A07 / Admin Users** — City, country, activity and judge profile. Confirm view-only restrictions for suspended users.
- [ ] **A08 / Transactions** — Reconcile platform commission, gross and net totals per currency.
- [ ] **A09 / Marketing & Design** — Investigate reported INR payment shown as USD. Retain original currency and amount.
- [ ] **A10 / Membership Pricing** — Manually priced multi-currency plans, design, marketing, invite packs, donations, waivers and storage. Distinguish creator charge from organizer payout.
- [ ] **A11 / News** — Fix upload and rename to Articles without restoring the homepage News block.
- [ ] **A12 / User Access** — Separate creator and organizer feature matrices across three tiers. Enforce in API and UI.
- [ ] **A13 / Organizer Payouts** — Missing bank details reported. Verify payout readiness with masked information and narrowly scoped access.
- [ ] **A14 / Design Requets** — Notify on status change via in-app and email once, with retries.

## [Front End Pages](https://www.tldraw.com/f/Q9wHWwRatb330kePrKkJA?d=v-11160.1943.25520.14848.page)

- [ ] **F01 / Home Page** — Fix organizer signup route, reset, hero and CTA customization, logos, marketplace, spotlight and ticket action. Hide empty sections. Keep private details off promo cards.
- [ ] **F02 / How its Works** — Organizer CTA opens festival signup.
- [ ] **F03 / Design** — No written callouts found. See O09 and A14 for related service workflows only.
- [ ] **F04 / Marketing** — Fix header gap, dark overlay, responsive spacing and signup CTA. Confirm which community block to remove.
- [ ] **F05 / Category Pages** — Campaign highlight cards for six relevant festivals or workshops per category.
- [ ] **F06 / Festivals** — Repair filters, completion-date range, runtime, language, country, rating, pricing, deadline states, affiliation, pagination, featured placements.
- [ ] **F07 / Projects** — Check login, plan and category visibility. Fix invitation debit, wishlist, previews, runtime, price, language and filters. Verify type vs category by placement.
- [ ] **F08 / Tickets** — Fix slow loading, date range, today/upcoming, price/free, event filters, offers, badges, role actions, links and pagination.
- [ ] **F09 / Single Festival Page** — Support cover 1200×400 and logo 400×400, sticky navigation, venues and times, final deadline, eligible reviews, voting, download and checkout donation.
- [ ] **F10 / Single Project Page** — Budget, poster, original title, languages, preview, invite, access conditions, purchase inquiry and mutual completion rule.
- [ ] **F11 / Single Creator Page** — Verify no private company ID leakage. Gate profile, contacts, attachments and projects separately. Fix producer, gallery and sticky mobile header.
- [ ] **F12 / Single Ticket Page** — Mobile checkout, availability, session venue/time, reservation expiry, free tickets, fee absorption, coupon, guest email cancellation and partial refunds.

## Creator detailed addendum
### Project, profile and access

### 01 My Project and 02 Manage Project • BOZ-01, 33–38, 40, 46

- [ ] C01 Use the same seven ordered steps in create and edit. Project Details → Project Specifications → Team & Credits → Awards & Official Selections → News & Updates → Media & Gallery → Review & Publish. Keep project news even though BOZ-18 removes homepage news.
- [ ] C02 Remove the locked state and obsolete lock copy for editable project fields including type, category and genres. Reflect edits on prior submissions as requested. Engineering recommendation: maintain revision history and preserve the original payment, evaluation, consent and submission timestamp. Test an edit after two submissions.
- [ ] C03 Use project name plus a unique number in URLs. Preserve old links. Swap language and origin country, add budget after genres, show duration in minutes. Check whether producer is displayed without selection and confirm intended behavior.
- [ ] C04 Separate listing status (Private, Festival, Drafts, Public) from media access (Festival Orgs Only, Private, Password Protected, Public). Verify actual controls against the drawing. Confirm defaults per field before changing them. Check Pro/Premium password entitlement. Do not change existing records in bulk.
- [ ] C05 Distinguish a trailer from the original. Offer a supported link or file upload. Route video to Bunny Stream and other project media to Bunny Storage with protected CDN delivery. Test video processing, missing files, link privacy and download permission separately. Keep BOZ-37 platform images on Hostinger.
- [ ] C06 Support Vimeo, YouTube, Wistia, SoundCloud, Audiomack, Bandcamp, Google Drive, Dropbox and OneDrive where provider permissions allow. Include optional external media password, bordered Recommended label, Upload File action and the embedding guidelines link from the original help document.
- [ ] C07 Show the live image count out of ten and up to four featured images first, defaulting to the first four. Test 0, 4, 10, 11 images, deletion and reselection. Use correct Project or Profile wording.

### 03 Manage Profile • BOZ-01, 40, 47 and dashboard appendix

- [ ] C08 Order Profile Information → Personal Details → Education & Qualifications → Social Media & Links → Recognition & Awards → News & Updates → Contact Information → Media & Gallery → Profile Settings → Review & Publish.
- [ ] C09 Validate up to ten links. Allow empty optional URLs and reject malformed values. Add company CIN / CRN / Tax Identifier. Review address and email visibility, larger input boxes and single-image counters against the original screen. Keep private contact and tax details out of public responses unless explicitly approved.
- [ ] C10 Implement separate Private, Public and festival-restricted profile views. For restricted views test signed-out, Standard, unverified, verified without invitation, verified with invitation for another creator and verified with at least one invitation for this creator. Use server-side checks on direct URLs as well as UI. Confirm whether a verified Standard organizer is excluded and whether restrictions cover project pages too.

### 04 My Tickets and 05 Notifications Setup • BOZ-23, 29–31, 41

- [ ] C11 Both canvases appeared empty. Use the existing documents for ticket history, offers, notifications and preferences. Do not invent a screen layout or delete these routes. Test ticket confirmation and transaction/withdrawal notifications end to end.

### 07 Download Requests • BOZ-38

- [ ] C12 Widen the request panel responsively. Approve per festival and project. The drawing requests password visibility after approval. Prefer a scoped expiring grant. If an external screener password is essential, limit disclosure to explicitly authorized recipients. Never expose account passwords. Test pending, approved, denied, expired and revoked access by direct URL.

## Phase 2 | Organizer to Creator delivery

### 06 Download Laurels and 08 Results & Certificate • dashboard appendix, BOZ-41

- [ ] C13 Link organizer Laurel Creator and Certificate Creator to delivery settings. Choose exactly one trigger for each asset, immediate on selection change or scheduled date/time with timezone. Test retry without duplication and a changed schedule.
- [ ] C14 Only show the correct recipient a download after organizer issuance or delivery. Display results after attachment and publication. Accept PNG, JPEG or PDF result files. Test unpublished and missing files. Put Group Stage before Honorable Mention.

## Phase 3 | Plans, cart and checkout

### 12 Plans & Subscriptions • BOZ-04, 06, 45, 48

- [ ] C15 Display Standard alongside Pro and Premium, monthly/annual switch, annual total, local currency and manual switching. Read features, thresholds, amounts and savings from Super Admin settings. Never hardcode example prices, 25% savings or submission thresholds. Test INR, EUR and USD fallback. Verify plan display matches checkout.
- [ ] C16 Standard sees Pro and Premium upgrades. Pro sees Premium. Confirm eligible offers and prevent repeat purchases of the current tier.

### 09 Creator Cart • BOZ-23, 31

- [ ] C17 Super Admin curates suggested festivals. Show cover, logo, festival name, last deadline, event dates and applicable Submit Now / Buy Ticket actions. Validate real dates and availability. Treat sample dates as layout examples.

### 10 Creator Checkout • BOZ-09, 14–17, 29, 31, 43–45, 48

- [ ] C18 Support relevant fields for submissions, tickets, plan upgrades and marketing services. Include project dropdown, category, deadline, booking timer, remaining slots, guest ticket registration, return to cart, card option and currency switch. Recheck availability on the server after purchase. Test two buyers racing for one slot.
- [ ] C19 For marketing purchases verify the annotated three-image counter, 1 MB per image, size and deadline labels, service tooltip and automatic eligible coupon. Support membership coupon entry. Keep sample codes and discount amounts out of production logic.
- [ ] C20 Show itemized submission/ticket prices, applicable protection, plan upgrade, marketing, optional donation, invitation discount, coupon discount, savings, service fee and grand total. Use one server-side calculation for checkout, payment, receipt, email and finance. Verify fee applied once and callback retries do not create extra orders.
- [ ] C21 Drawing proposes free submission protection for Premium and a seven-day protected withdrawal window with full refund and no processing deduction. Hide ineligible withdrawal and enforce the same rule server-side after policy approval. Test before, at and after expiry. Confirm ticket protection separately.
- [ ] C22 Use transaction ID as receipt number. Show brand, approved billing entity, currency, plan period and paid items. Email receipt and restrict receipt downloads to authorized Transactions. Support manual request for a separate Tax Invoice Copy. Confirm approved tax workflow.

## Phase 4 | Reconciliation and release checks

### 11 Finance • BOZ-07, 14–16, 29, 41, 43–45

- [ ] C23 Add Overview before Transactions and Revenue & Expenses after it. Align Payouts and Setup with Festival Finance. Include Withdrawn & Refunds, Reports, archive and report-download dialog. Verify unspecified Remove arrows against the exact screen before deleting controls.
- [ ] C24 Track IDs for payments, income, expenses and refunds. Include submission, ticket, membership, prize awards, refund and payout filters. Fix All Time and add season, monthly and custom dates. Support configurable Creator Season, local currency and session-end payout display. Verify payout schedule with owner.
- [ ] C25 Repair transaction and withdrawal notifications. Reconcile per-currency totals with PDF, XLSX and CSV and ensure BoxOffice collections are excluded from organizer payouts. Verify report permissions and mobile views.

## Owner decisions before activation

1. Drawing contains both Pro 12% / Premium 9% and Pro 9% / Premium 12%. BOZ-44 favors the first. Confirm Standard rate, fee bases, discount order, fixed processing currency and session payout timing.
2. Plan drawing shows 25 / 50 submissions, while the subscription document lists 10 / 25 paid submissions. Confirm whether illustration, eligibility or a different metric. Resolve previously conflicting prices.
3. Confirm separate defaults for project visibility and media access, Standard festival eligibility, and the producer selection behavior.
4. Confirm withdrawal start time, time zone, Premium coverage, fee components returned, approval exceptions and separate ticket policy. Confirm which discounts stack.
5. Request screenshots only for blank pages or unresolved arrow targets. Obtain the Festival Finance and organizer delivery references if exact visual matching is required.

## Final evidence

Provide a before/after screenshot at 360, 768 and 1440 px for changed screens, permission test results for direct URLs, test delivery logs with no secrets, a synthetic reconciliation example and rollback instructions. Leave external checks explicitly pending until run.

## Source appendix • Creator & Festival Dashboard left Side Menus.docx

```text
Creator / Submitter
Dashboard
Inbox
1. My Zone
My Profile (Add Page like My Festival)
My Projects – All the Project showing & Manage
My Wishlist
2. My Projects
Create Project
Project Download Requests
Project Laurels
Results & Certificates
Reviews & Ratings
3. Festivals & Submissions
My Submissions
My Tickets
3. Creative Studio
Poster & Ad Creator
Download Branding Kit
4. Services
Marketing Services
Design Services
Rent / Sale Project (Add Page)
5. Finance
Overview
All Transactions
Payments
Revenues (Awards & Prize Amount / Project Rent or Sale)
Withdrawals & Refunds (Festival Submission / Ticket Purchase)
Payouts
Payment Setup
Download Reports
6. Account & Settings
Manage Profile
Team & Roles
Notification Settings
Plans & Subscriptions
Account Settings
7. Developer
Integrations
Webhooks & API
8. Help & Support
Help Center / FAQs (Add Page)
Contact Support (Support / Help)
Upgrade Pro &Premium Plans
Festival
Dashboard
Inbox
01. My Zone
My Festival
My Submissions
My Tickets (Overview with Ticket Type)
My Wishlist
02. Festival Manage
Create & Manage Festival
Project Download Approvals
Online Screening & Manage
Discount & Waiver Code
Review & Ratings
04. Tickets & Attendees
Overview (Insight & Summary)
Create / Manage Tickets
BoxOffice Tickets
Ticket Sales & Bookings (Ticket Order)
Manage Attendees
Ticket Refunds & Cancellations
Ticket Settings (Settings)
05. Jury, Voting & Awards
Overview (Insight & Summary)
Create / Manage Judges (Judges Panel)
Jury Invitations (Invite Judges)
Manage Online Voting
Manage & Publish Results
3. Creative Studio
Poster & Ad Creator
Download Branding Kit
Create & Manage Laurels
Create & Manage Certificates
06. Marketing & Creative Studio
Poster & Ad Creator
Download Branding Kit
4. Services
Marketing Services
Design Services
5. Finance
Overview
All Transactions
Payments
Revenues (Festival Submission / Ticket Purchase)
Withdrawals & Refunds (Festival Submission / Ticket Purchase)
Payouts
Payment Setup
Download Reports
09. Account & Settings
Manage Profile
Team & Roles
Notification Settings
Email Settings
Submitter/Creator Email Setup
Ticket Email Setup
Judges Email Setup
Plans & Subscriptions
Account Settings
7. Developer
Integrations
Webhooks & API
8. Help & Support
Help Center / FAQs (Add Page)
Contact Support (Support / Help)
Upgrade Pro &Premium Plans
```

## Source appendix • Festival Subscription and super admin dashboard.docx

```text
Festival Subscription | PLANS | Monthly Fee | Yearly Fee | N/A | Validity 1 Year
Unlimited Festival Host Per Year | Premium | $9 | $49 |  | Subscription plan
Any 3 Festival Host Per Year | Pro | $12 | $79 |  | 
Any 1 Festival Host Per Year | Standard | Free | Free |  | 
Creator Subscription | PLANS | Monthly Fee | Yearly Fee | Paid Submission | One Time
Unlimited Submission and Premium Eligible - 25 paid Submission or Pay $79 Yearly or $8 Monthly | Premium | $ 5 | $29 | 25 paid Submission | Subscription plan
Unlimited Submission and Pro Eligible - 10 paid Submission or Pay $49 Yearly or $5 Monthly | Pro | $5 | $49 | 10 paid submission | 
Unlimited Festival Submission | Standard | Free | Free | N/A | 
Invite Projects / Get Projects (Invite to Festivals) | PLANS | Monthly | Yearly | N/A
Get Credits for festivals to Invite multi Projects (1 credit/Project) – after end of all pro or premium membership credits they can add credits with their current credits and invite Credits. For Standard Membership They need to be purchase credits. | 30 Credits | $18 | $32 | Credit plans
 | 70 Credits | $42 | $59 | 
 | 150 Credits | $90 | $105 | 
 | 320 Credits | $115 | $130 | 
 | 550 Credits | $135 | $149 | 
Suggestion of Super Admin Left Side Menu –
DASHBOARD
USER MANAGEMENT
FESTIVAL MANAGEMENT
SUBMISSION MANAGEMENT
TICKET MANAGEMENT
FINANCE MANAGEMENT
MEMBERSHIP MANAGEMENT
DESIGN MANAGEMENTMARKETING MANAGEMENT
ADS & PROMOTION MANAGEMENT
PAYMENT & COMMISSION MANAGEMENT
COMMUNICATION SYSTEM /CONTENT MODERATION
REPORT & ANALYTICS
AUTOMATION ENGINE
SECURITY & SYSTEM
SETTINGS
Super Admin Dashboard –
Real-Time Stats Cards -
Total Festivals & Creators (including Standard, Pro & Premium)
Active and deactivate Festivals & Creators
Verified and unverified  Festivals & Creators
Total Projects Submitting History / Details (Date Wise, Country wise, Year wise, Event wise)Total Tickets Purchase Details (Date Wise, Country wise, Year wise, Event wise)
Total Gross Revenue breakdown (Submission, Tickets, Donations, Design, Marketing, Membership)
Total Net Revenue breakdown (Submission, Tickets, Donations, Design, Marketing, Membership)
Total Expenses (Refunds - Festivals & Creators, Payouts - Festivals & Creators, Others)
Total Platform Commission Earned per Project basis and festival basis (day /yearly /monthly wise)
Pending Festival & Creator Approvals and Performance report
Refund History & Requests Previous, Refund Analysis & ReportsTop Project Category Using Report / Performance (Country wise, Year wise, Event wise)
Top genres Using Reports / Performance (Country wise, Year wise, Event wise)Top Festival Category Using Report /Performance (Country wise, Year wise, Event wise)Top Festival Using Report / Performance (Country wise, Year wise, Event wise)
Pending and upcoming Payments (Refunds & Payouts) & tracking history
Ticket Selling Reports (day /yearly /monthly wise) (Country wise, Year wise, Event wise)
Active Users - Festivals & Creators (Today)
Graphs -
Day/ Weekly / Monthly/ Yearly Revenue & Expenses Chart
All submissions Details Graph Country wise, Year wise, Event wise
Submission Trends
Top Performing Festivals & Creators
Country Wise Submission and heatmap
Notifications Panel -
New Festival & Creator Approval Request
Suspicious Activity
Latest Submission Table
Refund History & Requests
Payment FailuresMembership Deadline reminder and emailsSubmission confirmationAcceptance notificationRejection notificationPayment receipt
Features –
Super Admin Role-based access control (RBAC)
KYC verification system
Fraud detection system
Email verification status
Bulk Users/Creators/Festival Data import/export option
View payment history and manage (Transaction history, Project Submission payments, View Revenue Generate)
Manage System commission rate individually and flexibility ( Festival Wise - New or old / Year Wise / Review wise)
Assign subscription plan for new and old festiaval yearly/ Monthly for pro/premium - After 1 year / 2 year free
Approve, remove and add custom categories and sub category for Film festivals
Review & rating system manage all festivals (View,edit,remove,add )
Promo code/Coupon Code management - Create/update/delete promo code for submitter to get discount
Can create Clone festival of any
Auto-expire festivals after deadline
Auto-send reminder before deadline
Payment status Showing Festival wise and Project wise
Category wise filter showing
Submission tracking both Submitters & Festival Organizer
Multi Festivals, Workshops / Shows / Events showing
Force accept/reject Submission & Festivals /shows / Workshops
Submission control both Submitters & Festival Organizer
Submission Exports Every Filter wise
Refund manually (Strong Refund Handling System)
Download Project files (or cloud link) / Festival Files (or cloud link)
Flag /blocked suspicious content / Festival / Creators
Auto-notify Project maker when status changes
Auto-lock submissions after deadline
Auto-generate submission ID
Duplicate Project detection
Review and Rating System
AI-based Project category suggestion
Auto Commission Split
Auto Invoice Generation (PDF)
Auto payout scheduling (weekly/monthly)
Manual payout override
GST/VAT Support and management
Affiliate tracking and management
IF deadline reached → Close submissions
IF payment successed → Confirm submission
IF organizer inactive 30 or 60 days → Send reminder
IF refund requested → Notify admin
IF get awarded → Generate certificate (Certificate auto-generator)
Daily cleanup for speed and cache clear
Email queue processing
Payment reconciliation
AI Chatbot for Support / Solve Complains
Expired festival auto-archive
Bulk email system
IF deadline reached → Close submissions
IF payment successed → Confirm submission
IF organizer inactive 30 or 60 days → Send reminder
IF refund requested → Notify admin
IF get awarded → Generate certificate (Certificate auto-generator)
Login activity logs
IP tracking & Blocking
Fraud detection system
Duplicate Project detection
Two-factor authentication
Role permission matrix
API key management
Webhook System
Backup & restore system
Secure file storage System
Secure Website Security for hacking / Debugging
Cookie Settings
File Encryption
***All security details can Export to : .csv,.xlsx,.pdf
Multicurrency Management
Multilanguage Management
```

## Source appendix • Project Submission Aggrement.docx

```text
PROJECT SUBMISSION AGREEMENT
Last Updated: [Insert Date]
This Project Submission Agreement (“Agreement”) is entered into between:
BoxOfficeZone, registered under the laws of India, and the submitting Project Name by Creator Name. By submitting a project, the Submitter must agree to the following:
1. Ownership & Rights Declaration
The Submitter confirms that:
They are the legal owner of the Project submitted.
Full legal rights to all project components—such as music, footage, scripts, performances, and third-party materials.
Theproject does not infringe any copyright, trademark, or intellectual property rights.
Performer releases obtained
No defamatory or unlawful material
Corporate or institutional applicants must have the appropriate authority to enter into legal obligations or make decisions on behalf of their respective organizations.
2. Submission Purpose
The Project is submitted solely for:
Festival Consideration & Screening
JudgesReviews&Ratings
Programming evaluation
Voting Audience
Purchase Tickets
3. Nature of Platform
The Platform operates as a submission facilitation intermediary and:
Does not produce, distribute, sell, or commercially exploit Projects.
Does not claim ownership of the project
Acts solely as a technology service provider.
4. License Grant (Limited)
The Submitter grants the platform a non-exclusive, royalty-free, limited license to:
Stream or showing the project privately for internal jury review, Online Event or Audience Choice Prospectives
Use Project stills, posters, trailer (if provided) for promotional purposes.
This license does not transfer ownership.
5. Screening Rights
Submission does NOT automatically guarantee:
Selection or any Awarded
Public screening
Separate agreement may be required if project is selectedor awarded by the festival
6. Fees & Refund Policy
Submission fees are non-refundable unless technical error occurs:
Fee payment does not guarantee selection.
Submission fees are service charges.
Selection depends on the festival organizers.
Submission fees refundable if submitter get add protection.
7. Liability & Indemnification
The Submitter agrees to indemnify and hold harmless the platform from:
Copyright claims &violations.
Legal claims and Privacy violations
Third-party complaints
Trademark disputes
Technical online streaming issues beyond reasonable control
8. Force Majeure
Platform not responsible for delays due to:
Government restrictions
Cyber attacks
Natural disasters
Payment gateway outages
9. DataUsage
Personal data collected will be processed according to our Privacy Policy and
may include:
Name
Email
Payment information
Project files
Country of origin
Compliance under:
Ministry of Electronics and Information Technology
European Union (GDPR, if applicable)
10. Data Security
Any Submission and transactionwith data restriction policy:
SSL encryption mandatory
Restricted internal access
No public hosting of project
11. GDPR Rights (If EU Users)
EU submitters may:
Request data deletion
Request data access
Withdraw consent
Data deletion requests processed within 30 days.
12. Arbitration&Amendments
Disputes may be resolved through arbitration under Indian Arbitration Actand Platform may update terms with notice on website.
13. Governing Law
This Agreement shall be governed by the laws of India, and disputes shall be subject to jurisdiction of courts in Kolkata, West Bengal.
☐ I have read and agree to theProject Submission Agreement.
☐ I confirm I own all rights of this project☐ I confirm music and other details are licensed.☐ I accept legal responsibility,Rules & Regulations , Privacy Policy and terms & Conditions
```

## Source appendix • Troubleshooting Vimeo and YouTube Embeds.docx

```text
Troubleshooting Video, Audio & File Embeds
BoxOfficeZone allows filmmakers, photographers, musicians, writers and other creative professionals to share their projects using supported external hosting platforms or direct file uploads.
Creators can link videos, music, audio recordings, screenplays, scripts, documents, images and posters to their BoxOfficeZone project profiles.
When a supported link is submitted correctly, festival organizers and authorized reviewers can view or listen to the content directly within the BoxOfficeZone platform, without needing to visit the original hosting website.
Please follow the instructions below to ensure your embedded content displays and works correctly.
VIDEO HOSTING – VIMEO, YOUTUBE & WISTIA
If your film or trailer is already hosted on Vimeo, YouTube or Wistia, you can simply link the video to your BoxOfficeZone project.
Festival organizers and authorized reviewers will be able to watch your film through the embedded video player on your project page, provided the hosting platform's privacy and embedding settings allow access.
If a festival requires a downloadable copy of your film for physical screenings or festival programming, you must separately enable downloading or provide an authorized download link. Embedding a video does not automatically grant download permission.
Vimeo
If you are linking a video through Vimeo, make sure your video settings allow embedding. This enables your video player to appear directly within BoxOfficeZone while maintaining the privacy settings supported by Vimeo.
To enable embedding:
Log in to your Vimeo account.
Open the video you want to share.
Select Share → Embed.
Open Embed Privacy.
Under "Where Can This Video Be Embedded?", select "Anywhere" or add BoxOfficeZone's authorized domain if supported by your Vimeo plan.
Set your video link privacy to Public, Unlisted or Password, according to your requirements.
Copy the complete Vimeo video sharing URL.
Paste the link into the Vimeo video field in your BoxOfficeZone project.
Important:
Make sure embedding is enabled.
Preserve the complete sharing URL, including any privacy-related parameters.
For password-protected videos, provide the required password through the designated secure access field.
If the video player displays an error or a privacy restriction message, review your Vimeo embedding and privacy settings.
Trailers intended for public viewing should have suitable public visibility and embedding permissions.
Vimeo Help: https://help.vimeo.com/
YouTube
If you are linking a YouTube video, make sure your video visibility is set to Public or Unlisted. Private YouTube videos cannot be accessed by ordinary external embedded viewers.
To enable embedding:
Log in to YouTube Studio.
Select Content.
Choose the video you want to share.
Open the video details.
Select Show More.
Find the License and Distribution or embedding-related settings.
Make sure Allow Embedding is enabled, where available.
Set the video visibility to Public or Unlisted.
Copy the YouTube video URL.
Paste the link into your BoxOfficeZone project.
Important:
Private videos cannot be viewed by festival organizers through a normal embedded player.
Unlisted videos can generally be watched by anyone who has access to the link.
YouTube does not provide Vimeo-style password-protected private screeners through its standard unlisted-video feature.
Some videos may be restricted by age, region, copyright or account permissions.
YouTube Help: https://support.google.com/youtube/
Wistia
Wistia provides professional video hosting with customizable embedded players and privacy options.
To enable embedding:
Log in to your Wistia account.
Upload your film or open the existing video.
Open the video sharing or embed settings.
Configure the privacy and access permissions.
Select the Embed option.
Copy the supported media URL or embed information.
Paste the link into your BoxOfficeZone project.
Important:
Make sure the video is available to the intended viewers.
Configure password protection or domain restrictions where applicable.
If using a restricted embed, allow the BoxOfficeZone domain.
A share link and an embed URL may be different. Use the supported video link format.
Wistia Help: https://support.wistia.com/
MUSIC & AUDIO HOSTING – SOUNDCLOUD, AUDIOMACK & BANDCAMP
Creators can share original songs, music compositions, background scores, soundtracks, albums, podcasts and other audio projects through supported music hosting platforms.
When linking external music, ensure that the track is accessible to the intended festival organizers and that embedding is permitted.
SoundCloud
SoundCloud allows creators to upload and share music tracks, audio recordings and other sound projects.
To enable embedding:
Log in to your SoundCloud account.
Open the track you want to share.
Select the Share option.
Open the Embed tab.
Review the track's privacy settings.
Ensure that the track is public or that its private sharing link is accessible to the intended reviewers.
Copy the supported track URL.
Paste the link into your BoxOfficeZone Music & Audio field.
Important:
Private tracks require the appropriate secret sharing link.
Make sure the track can be played by the intended reviewers.
Do not use a link that requires an inaccessible account login.
If embedding is disabled or restricted, the player may not display correctly.
SoundCloud Help: https://help.soundcloud.com/
Audiomack
Audiomack allows independent musicians and creators to share songs, albums and audio projects.
To enable embedding:
Log in to your Audiomack account.
Open the song or album you want to share.
Locate the Share option.
Copy the supported sharing URL.
Confirm that the content is available to the intended viewers.
Paste the link into your BoxOfficeZone Music & Audio field.
Important:
Make sure the song or album is accessible.
Private links must have the required viewing permissions.
If the audio player does not appear, check whether the content supports external embedding.
Audiomack: https://audiomack.com/
Bandcamp
Bandcamp allows musicians and composers to upload and share individual tracks, albums and soundtracks.
To enable embedding:
Log in to your Bandcamp account.
Open your artist or album page.
Locate the Share or Embed option.
Copy the supported sharing URL or player embed information.
Check that the track or album is accessible to the intended reviewers.
Paste the supported link into your BoxOfficeZone Music & Audio field.
Important:
Private or draft releases may have additional access restrictions.
Ensure that the intended festival organizers can access the music.
Public album pages and eligible private streaming links can be used according to their sharing permissions.
Bandcamp: https://bandcamp.com/
SCRIPT, DOCUMENT, IMAGE & POSTER HOSTING – GOOGLE DRIVE, DROPBOX & ONEDRIVE
Creators can submit screenplays, scripts, stories, synopses, treatments, project proposals, photographs, artwork, posters and other supporting documents through supported cloud storage platforms.
When linking an external document, make sure the sharing permissions allow authorized festival organizers to access the file.
Google Drive
Google Drive supports sharing and previewing PDF, DOCX, image and other compatible files.
To enable sharing:
Log in to your Google Drive account.
Upload your script, document, image or poster.
Right-click the file and select Share.
Under General Access, select the appropriate sharing option.
Select Anyone with the link if you want link-based access, or use restricted access when the BoxOfficeZone integration supports authorized reviewer permissions.
Set the permission to Viewer.
Copy the sharing link.
Paste the link into your BoxOfficeZone project.
Important:
Make sure the reviewer has permission to access the file.
Use Viewer permission instead of Editor permission.
Restricted Google Drive files will not be accessible to reviewers unless they are specifically authorized.
Google Drive previews may require an authenticated Google account depending on the sharing settings.
Google Drive Help: https://support.google.com/drive/
Dropbox
Dropbox allows creators to share scripts, PDFs, photographs, posters and other project documents.
To enable sharing:
Log in to your Dropbox account.
Upload your file.
Locate the file and select Share.
Create a sharing link.
Configure the appropriate viewing permissions.
If available under your subscription, enable password protection or link expiry.
Copy the sharing URL.
Paste the link into your BoxOfficeZone project.
Important:
Ensure the link allows the intended reviewers to view the file.
Use view-only permissions.
Password-protected links require the password to be provided securely.
If a preview is unavailable, reviewers may need to open the file externally.
Dropbox Help: https://help.dropbox.com/
Microsoft OneDrive
OneDrive supports sharing Word documents, PDFs, images, posters and other project materials.
To enable sharing:
Log in to your Microsoft OneDrive account.
Upload the required file.
Select the file and click Share.
Configure the link access permissions.
Select viewing permission instead of editing permission.
Copy the sharing URL.
Paste the link into your BoxOfficeZone project.
Important:
Confirm that the link is accessible to the intended reviewers.
Avoid links restricted to your organization unless the reviewers have authorized access.
Password protection and expiry options may depend on your Microsoft subscription.
OneDrive Help: https://support.microsoft.com/onedrive
DIRECT FILE UPLOAD TO BOXOFFICEZONE
Creators who do not wish to use external hosting platforms can upload supported files directly to BoxOfficeZone.
Depending on the submission category, the following formats may be accepted.
Music & Audio:
MP3
WAV
AAC
FLAC
M4A
Scripts & Documents:
PDF
DOC
DOCX
FDX
FOUNTAIN
TXT
RTF
Images & Posters:
JPG / JPEG
PNG
WEBP
Video:
MP4
MOV
Other formats supported by the BoxOfficeZone video upload system.
Directly uploaded files will be processed and stored using BoxOfficeZone's designated media storage infrastructure. Authorized festival organizers can access the content through the relevant project page.
File size limits, supported formats and storage allowances are subject to BoxOfficeZone's current upload policy and membership plan.
IMPORTANT SUBMISSION & PRIVACY GUIDELINES
Before submitting your project, please check the following:
Make sure your video, audio or document link is correct.
Confirm that the content is accessible to the intended festival organizers.
Check that embedding and sharing permissions are enabled wherever required.
Provide passwords only through designated secure access fields.
Enable downloading only if you authorize festivals to download your content.
Do not submit links that require reviewers to purchase or subscribe to access your work.
Make sure your project files are not expired, deleted or removed from the original hosting platform.
Ensure that you have the necessary rights and permissions to share the submitted content.
Please note: BoxOfficeZone cannot guarantee the availability of externally hosted content if the original creator changes its privacy settings, removes the content or disables embedding.
NEED HELP?
If your video, music, script, document, image or poster is not displaying correctly on BoxOfficeZone, please check your hosting platform's sharing and privacy settings first.
If the problem continues, contact the BoxOfficeZone Support Team.
BoxOfficeZone – Where Creators Meet Festivals
Website: https://www.boxofficezone.com/Support: support@boxofficezone.com
```
