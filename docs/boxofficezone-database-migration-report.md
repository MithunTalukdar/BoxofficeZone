![alt text](image.png)# PostgreSQL মাইগ্রেশন • ব্যাচ ৩১

## ব্যাচ ১২৯ (MongoDB Phase 6 Runtime Switch & Cutover)

- `scripts/generate-mongo-schema-meta.mjs` → `src/lib/mongodb/schema-meta.generated.ts`: `170` মডেল (`Workshop`-সহ), `0` unresolved relations।
- `src/lib/mongodb/prisma-mongo-adapter.ts` + `src/lib/mongodb/raw-sql-mongo.ts`: পূর্ণ Prisma-compatible MongoDB runtime engine (`Decimal128` ↔ `Prisma.Decimal`, nested relations, `_count`, callback + batch ACID `$transaction`, `onDelete: Cascade`/`SetNull`, `P2002`/`P2025`, এবং সব `63`টি raw SQL প্যাটার্ন)।
- `src/lib/auth.ts` ও `src/lib/mongodb/client.ts`: `BOZ_DB_DRIVER=mongodb` সুইচ + `ensureCoreMongoIndexes` auto-bootstrap (default `postgresql` অপরিবর্তিত)।
- `scripts/boz-mongodb-phase6.test.ts` (আসল MongoDB `7.0.24` Replica Set): **`7/7 pass` (`18.1s`)** — 5-ওয়ে কনকারেন্ট `FOR UPDATE` oversell race (`1` winner) ও Better Auth `prismaAdapter` সহ।
- `scripts/boz-mongo-bootstrap.ts` ও `docs/boxofficezone-mongodb-deploy-guide.md` তৈরি। *(লাইভ Atlas + 497-রুট parity পরীক্ষার আগে VPS থেকে PostgreSQL বন্ধ করা যাবে না।)*

## ব্যাচ ১১৮

কোনো স্কিমা বা মাইগ্রেশন পরিবর্তন হয়নি (Hotfix 108.1 ও ব্যাচ ১০৯–১১৮ পূর্ণ CI যাচাইকৃত: `63/63` unit, `368/368` build, `120/120` IT, ESLint `0/192`)।

## ব্যাচ ১০৮

কোনো স্কিমা বা মাইগ্রেশন পরিবর্তন হয়নি।

## ব্যাচ ১০৭

কোনো স্কিমা বা মাইগ্রেশন পরিবর্তন হয়নি।

## ব্যাচ ১০৬

কোনো স্কিমা বা মাইগ্রেশন পরিবর্তন হয়নি।

## ব্যাচ ১০৫

কোনো স্কিমা বা মাইগ্রেশন পরিবর্তন হয়নি (কেবল লোকাল `var/ui-postgres`-এ ৫টি `@preview.local.test` টেস্ট অ্যাকাউন্ট যোগ করা হয়েছে)।

## ব্যাচ ১০৪

কোনো স্কিমা বা মাইগ্রেশন পরিবর্তন হয়নি।

## ব্যাচ ১০৩

কোনো স্কিমা বা মাইগ্রেশন পরিবর্তন হয়নি।

## ব্যাচ ১০২

কোনো নতুন স্কিমা/মাইগ্রেশন পরিবর্তন হয়নি (ব্যাচ ১০০-এর `20261227000100_workshops_module` আগে থেকেই `var/ui-postgres`-এ সক্রিয়)।

## ব্যাচ ১০০ (`20261227000100_workshops_module`)

পুরোপুরি additive নতুন মাইগ্রেশন (`workshop_provider`, `workshop`, `workshop_session`, `workshop_ticket_type`, `workshop_discount_code`, `workshop_booking`, `workshop_attendee`, `workshop_waitlist`, `workshop_certificate`, `workshop_review` — ১০টি নতুন টেবিল, পুরোনো কোনো টেবিলে হাত দেওয়া হয়নি)। `scripts/preview-schema.mjs` ও `boz-preview.test.mjs` (`9`টি migration, **`8/8` পাস**) আপডেটকৃত এবং `dev:ui` চালুর সময় `var/ui-postgres`-এ নিরাপদে `Applied 1 local preview migrations.` সম্পন্ন। Prisma Client `7.8.0` পুনঃজেনারেটকৃত (`PRISMA_EXIT=0`, `2.01s`)।

## ব্যাচ ৯৮

কোনো স্কিমা বা মাইগ্রেশন পরিবর্তন হয়নি (২০৪ migration, ১৪টি পরিচিত legacy অমিল অপরিবর্তিত)।

## ব্যাচ ৯৭ (MongoDB Cutover Phase 5 Repository Core)

লাইভ PostgreSQL স্কিমা অপরিবর্তিত (২০৪ migration, ১৪টি পরিচিত legacy অমিল)। MongoDB Phase 5 (`catalog-repo.ts` + ১১টি নতুন index) সম্পন্ন ও Replica Set-এ যাচাইকৃত (`7/7` + `6/6` পাস)।

## ব্যাচ ৯৬ (MongoDB Cutover Phase 3–4 Repository Core)

লাইভ PostgreSQL স্কিমা অপরিবর্তিত (২০৪ migration, ১৪টি পরিচিত legacy অমিল)। MongoDB Financial Core (`checkout-repo.ts`), ১০-সিরিজ Super Admin analytics ও role-scoped summaries যাচাইকৃত (`7/7` + `8/8` Replica Set পাস, `ticket_order.total` ফিক্সসহ)।

## ব্যাচ ৯৫ (MongoDB Cutover Phase 2 কোর)

লাইভ PostgreSQL স্কিমা অপরিবর্তিত (২০৪ migration, ১৪টি পরিচিত legacy অমিল)। `package.json`-এ `mongodb@6.22.0` যোগ ও `src/lib/mongodb/*` + Better Auth `mongodbAdapter` + `/api/v1/admin/mongodb/health` যাচাইকৃত (`6/6` Replica Set পাস, `relaxLegacyIdIndex` ফিক্সসহ)।

## ব্যাচ ৯৪ (MongoDB Cutover Phase 0–1)

লাইভ PostgreSQL স্কিমা অপরিবর্তিত (২০৪ migration, ১৪টি পরিচিত legacy অমিল)। মালিকের MongoDB সিদ্ধান্ত অনুযায়ী পূর্ণ ৬-ধাপের পরিকল্পনা (`docs/boxofficezone-mongodb-migration-plan.md`) ও বাস্তব MongoDB `7.0.24` Replica-Set runtime core (`8/8` পাস, `159` collections / `903` docs / `298` indexes রিস্টোরকৃত) সম্পন্ন।

## ব্যাচ ৯৩

কোনো নতুন PostgreSQL মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি (২০৪ migration, ১৪টি পরিচিত legacy অমিল অপরিবর্তিত)। `admin-analytics/shared.ts` `$3` → `$2` SQL parameter বাগ সংশোধন ও অবশিষ্ট সব wallet/payout mutation-এ `FOR UPDATE` + atomic claim চালু হয়েছে।

## ব্যাচ ৯২

কোনো নতুন PostgreSQL মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি (২০৪ migration, ১৪টি পরিচিত legacy অমিল অপরিবর্তিত)। `marketing/bookings` ও `creator-earnings`-এ অ্যাপ্লিকেশন-স্তরে `FOR UPDATE` lock, payment replay যাচাই ও atomic `updateMany` claim যুক্ত; `@@unique` replay constraint স্কিমা অনুমোদন সাপেক্ষে ঐচ্ছিক ফলো-আপ হিসেবে রাখা হয়েছে।

## ব্যাচ ৯১

কোনো নতুন PostgreSQL মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি (২০৪ migration, ১৪টি পরিচিত legacy অমিল অপরিবর্তিত)। অডিটে চিহ্নিত: `Submission`, `CreatorEarning` ও `MarketingBooking` মডেলে এখনো `paypalCaptureId`/`razorpayPaymentId`-এ `@@unique` replay constraint নেই — স্কিমা অনুমোদন ছাড়া বদলানো হয়নি।

## ব্যাচ ৯০

কোনো নতুন PostgreSQL মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি (২০৪ migration, ১৪টি পরিচিত legacy অমিল অপরিবর্তিত)। `boz-archive`/`boz-preview` `8/8` ও দুটি MongoDB আর্কাইভ `inspect` পাস; `portableCount: 0`। উল্লেখ্য: `DEPLOY.md` অনুযায়ী বর্তমান প্রোডাকশন (`https://boxofficezone.com`) PostgreSQL 16 + PM2 + Caddy-তে চলছে।

## ব্যাচ ৮৯

কোনো নতুন PostgreSQL মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি (২০৪ migration, ১৪টি পরিচিত legacy অমিল অপরিবর্তিত)।

## ব্যাচ ৮৮

কোনো নতুন PostgreSQL মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি (২০৪ migration, ১৪টি পরিচিত legacy অমিল অপরিবর্তিত)।

## ব্যাচ ৮৭

কোনো নতুন PostgreSQL মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি (২০৪ migration, ১৪টি পরিচিত legacy অমিল অপরিবর্তিত)।

## ব্যাচ ৮৬

কোনো নতুন PostgreSQL মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি (২০৪ migration, ১৪টি পরিচিত legacy অমিল অপরিবর্তিত)।

## ব্যাচ ৮৫

কোনো নতুন PostgreSQL মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি (২০৪ migration, ১৪টি পরিচিত legacy অমিল অপরিবর্তিত)।

## ব্যাচ ৮৪

কোনো নতুন PostgreSQL মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি (২০৪ migration, ১৪টি পরিচিত legacy অমিল অপরিবর্তিত)।

## ব্যাচ ৮৩

কোনো নতুন PostgreSQL মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি (২০৪ migration, ১৪টি পরিচিত legacy অমিল অপরিবর্তিত)।

## ব্যাচ ৮২

কোনো নতুন PostgreSQL মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি (২০৪ migration, ১৪টি পরিচিত legacy অমিল অপরিবর্তিত)।

## ব্যাচ ৮১

কোনো নতুন PostgreSQL মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি (২০৪ migration, ১৪টি পরিচিত legacy অমিল অপরিবর্তিত)।

## ব্যাচ ৮০

কোনো নতুন PostgreSQL মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি (২০৪ migration, ১৪টি পরিচিত legacy অমিল অপরিবর্তিত)।

## ব্যাচ ৭৯

কোনো নতুন PostgreSQL মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি (২০৪ migration, ১৪টি পরিচিত legacy অমিল অপরিবর্তিত)।

## ব্যাচ ৭৮ব • নতুন পোস্ট-ব্যাচ-৭৬ ব্যাকআপ ও MongoDB Atlas স্টেজিং আমদানি

`dev:ui` বন্ধ করে নতুন পোস্ট-ব্যাচ-৭৬ ব্যাকআপ তৈরি (`physical-2026-12-26T11-25-46-475Z.boz`, `preview-2026-12-26T11-25-52-235Z.boz`, `mongo-2026-12-26T11-26-30-311Z.boz`) এবং মালিকের অনুমোদিত MongoDB Atlas ক্লাস্টারে দুটি **পৃথক, অমার্জড** স্টেজিং ডেটাবেসে যাচাইকৃত readback সহ ইমপোর্ট সম্পন্ন ([বিস্তারিত](boxofficezone-recovery.md)):
- `boz_stage_342f63060d23483fcedc3741` ← `mongo-2026-12-26T11-26-30-311Z.boz` (`159` tables, `903` docs, `298` indexes)
- `boz_stage_61e3510ba93033638006fddf` ← `mongo-old-2026-12-25T16-20-29-528Z.boz` (`159` tables, `28` docs, `298` indexes)

কোনো ক্রেডেনশিয়াল রিপো বা `.env.mongodb.local`-এ লেখা হয়নি। লাইভ অ্যাপ এখনো PostgreSQL-এ চলছে; `BOZ-28` `PARTIAL`।

## ব্যাচ ৭৮

কোনো নতুন মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি (২০৪ migration, ১৪টি পরিচিত legacy অমিল অপরিবর্তিত)।

## ব্যাচ ৭৭

কোনো নতুন মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি (২০৪ migration, ১৪টি পরিচিত legacy অমিল অপরিবর্তিত)। `video_asset.purpose` কলামে runtime-only `"project-pending"` মান ব্যবহৃত হয়েছে (কোনো DDL পরিবর্তন নেই)।

## ব্যাচ ৭৬

নতুন additive মাইগ্রেশন [20261226000100_commercial_policy_controls](../prisma/migrations/20261226000100_commercial_policy_controls/migration.sql) যোগ হয়েছে (`platform_setting`-এ ৪টি কলাম: `ticketNonProtectedWindowHours DEFAULT 24`, `ticketProtectedWindowDaysBeforeEvent DEFAULT 7`, `ticketNonProtectedProcessingFeePct DECIMAL(5,2) DEFAULT 5`, `accountDeletionGraceDays DEFAULT 7`)। `scripts/preview-schema.mjs` allowlist-এ যুক্ত; `boz-preview.test.mjs` **৫/৫** (rollback ও restart persistence সহ) এবং `boz-migrations.mjs --report` **২০৪ migration, ১৪ নির্দিষ্ট legacy অমিল** (`PASS`, `exit 0`)। `dev:ui` পুনরায় চালু হলে `var/ui-postgres`-এ ট্রানজ্যাকশনাল আপগ্রেড হবে। ব্যাচ ৭৫-এর তাজা এনক্রিপ্টেড ব্যাকআপ সংরক্ষিত।

## ব্যাচ ৭৫

কোনো নতুন PostgreSQL মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি (২০৩ migration, ১৪টি নির্দিষ্ট legacy অমিল অপরিবর্তিত)। `dev:ui` বন্ধ অবস্থায় তাজা এনক্রিপ্টেড ব্যাকআপ ও স্থানীয় MongoDB 7.0.24 রিহার্সাল সম্পন্ন ([বিস্তারিত](boxofficezone-recovery.md)): `physical-2026-12-25T20-10-18-508Z.boz` (১,৭৫৮ ফাইল), `preview-2026-12-25T20-11-20-357Z.boz` (১৫৯ টেবিল, ৯০৩ সারি, ১৭৭ FK, ২ sequence), এবং `mongo-2026-12-25T20-12-25-245Z.boz` (১৫৯ collection, ৯০৩ নথি, ২৯৮ index, ২ sequence)। `scripts/boz-mongo.mjs inspect` দিয়ে PII-মুক্ত যাচাই পাস। লাইভ অ্যাপ PostgreSQL-এই রাখা হয়েছে; রিমোট MongoDB import, adapter রূপান্তর ও cutover হয়নি (`BOZ-28` `PARTIAL`)।

## ব্যাচ ৭৪

কোনো নতুন মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি। `node scripts/boz-migrations.mjs --report` পুনরায় চালিয়ে ২০৩ migration, ১৪টি নির্দিষ্ট legacy অমিল ও `exit 0` নিশ্চিত হয়েছে।

## ব্যাচ ৭৩

কোনো নতুন মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি। ব্যাচ ৬৮-এর ২০৩ migration, ১৪টি নির্দিষ্ট legacy অমিল ও exit 0 ফল অপরিবর্তিত।

## ব্যাচ ৭২

কোনো নতুন মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি। ব্যাচ ৬৮-এর ২০৩ migration, ১৪টি নির্দিষ্ট legacy অমিল ও exit 0 ফল অপরিবর্তিত।

## ব্যাচ ৭১

কোনো নতুন মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি। ব্যাচ ৬৮-এর ২০৩ migration, ১৪টি নির্দিষ্ট legacy অমিল ও exit 0 ফল অপরিবর্তিত।

## ব্যাচ ৭০

কোনো নতুন মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি। ব্যাচ ৬৮-এর ২০৩ migration, ১৪টি নির্দিষ্ট legacy অমিল ও exit 0 ফল অপরিবর্তিত।

## ব্যাচ ৬৯

কোনো নতুন মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি। ব্যাচ ৬৮-এর ২০৩ migration, ১৪টি নির্দিষ্ট legacy অমিল ও exit 0 ফল অপরিবর্তিত।

## ব্যাচ ৬৮

কোনো নতুন মাইগ্রেশন বা স্কিমা পরিবর্তন হয়নি। `node scripts/boz-migrations.mjs --report` পুনরায় চালিয়ে ২০৩ migration, ১৪টি নির্দিষ্ট legacy অমিল ও exit 0 নিশ্চিত করা হয়েছে।

## ব্যাচ ৬০–৬৪

[ব্যাকআপ ও MongoDB মহড়া](boxofficezone-recovery.md) • BOZ-28 PARTIAL। স্থানীয় বর্তমান ও পুরোনো কপি আলাদা। দুটোতেই SQL restore, ১৫৯টি collection এবং ২৯৮টি করে index যাচাই। যথাক্রমে ৯০৩ ও ২৮টি নথি বাইটে বাইটে মিলেছে। SQL-এর ১৭৭টি foreign key MongoDB-তে নিজে থেকে বলবৎ হয় না। মূল অ্যাপ বদলানো হয়নি। ২০৩ migration, ১৪টি পরিচিত অমিলসহ পাস।

**VERIFIED** শুধু মেমরিতে PGlite, Windows Prisma schema engine ও কৃত্রিম ডেটার জন্য। লাইভ বা staging-এর migration history পাওয়া যায়নি।

- `node scripts/boz-migrations.mjs --report` আলাদা ফাঁকা ডেটাবেসে datamodel ও ক্রমানুসারে SQL চালায়। কলামের ধরন, nullability, default, constraint, index ও enum মেলায়। প্রথমবার ১৯৯ migration-এ ৮১টি পার্থক্য, exit 1। পূর্বের রিপোর্ট স্থানীয় var/boz-31/baseline-drift.json।
- [নতুন SQL](../prisma/migrations/20261224000500_restore_schema_objects/migration.sql) এক লেনদেনে video_asset, plan_card_feature_list, দুই projectTypeId FK ও index, টেবিল দুটিসহ ৫৭ কলাম তৈরি করে। পূর্বের metadata অনুপস্থিত থাকলে পুরোনো festival-এর যোগাযোগ private রাখা হয়। নতুন রেকর্ডে schema default, বিদ্যমান visibility মান অপরিবর্তিত। পুরোনো invite credit-এর USD হলো সংরক্ষিত লেজারের একক। chargedAmount ফাঁকা থাকলে পূর্বের বাহ্যিক চার্জের মুদ্রা অনুমান করা যাবে না।
- পুনরায় পরীক্ষা ২০০ migration, ১৪টি নথিভুক্ত অমিল, exit 0। পুরোনো synthetic festival-এর মালিক, private মান ও পুনরায় চালানোর পর স্পষ্টভাবে বদলানো মান অক্ষত। [সুনির্দিষ্ট পার্থক্য](../scripts/boz-retained-schema.json) হুবহু মেলানো হয়। তিনটি শক্তিশালী array NOT NULL, দুটি পুরোনো Vimeo কলাম, নয়টি index রাখা হয়েছে। এগুলোর মধ্যে একাধিক সক্রিয় refund ঠেকানো partial unique index আছে। category ও genre নামের global unique index একই নাম ভিন্ন project type-এ আটকাতে পারে। taxonomy নীতি মিলিয়ে তার পর scope বদল প্রয়োজন।
- টাইমস্ট্যাম্পের precision, নিজস্ব triggers, extension ও বাস্তব ডেটার অমিল পুরোপুরি মাপা হয়নি। PostgreSQL staging-এ আগের schema, applied checksums, আগে থেকেই থাকা objects, invalid FK, duplicate ও পরিমাণ মিলিয়ে তারপর পরীক্ষামূলক প্রয়োগ। ভিন্ন definition-সহ একই নাম থাকলে আগে reconciliation। SQL-এর IF NOT EXISTS ভুল definition মেরামত করে না। মাইগ্রেশনের পর পুরোনো ডেটা, backup থেকে restore ও rollback rehearsal বাকি। MongoDB-তে কোনো পরিবর্তন হয়নি।

[পরীক্ষা](../scripts/boz-migrations.mjs) ও [শেয়ার করা schema diff](../scripts/boz-schema.mjs) শুধু অস্থায়ী ডেটাবেস ব্যবহার করে।

## ব্যাচ ৩৫

[টিকিট checkout](../prisma/migrations/20261224000600_ticket_checkout/migration.sql) যোগ করার পর ২০১টি migration চালিয়ে একই ১৪টি retained পার্থক্য। gateway ও orderId সমন্বয়ে primary key, gateway ও paymentId এবং bookingRef-এর জন্য unique index। বিদ্যমান ticket_order মুছে বা ধরে ধরে নতুন payment proof বানানো হয়নি। পুরোনো unfulfilled order reconcile না করা পর্যন্ত release বন্ধ।

## ব্যাচ ৩৭

[আসন সংরক্ষণ](../prisma/migrations/20261224000700_ticket_hold/migration.sql) যোগ করে ২০২টি migration পাস। ১৪টি বিদ্যমান অমিল একই। holdId ও ticketTypeId যৌথ চাবি। টিকিটের ধরন মুছলে সংশ্লিষ্ট অস্থায়ী সংরক্ষণ সরে। ticket type ও buyer hash অনুযায়ী আলাদা expiry index। মেয়াদ পেরোলেই হিসাব থেকে বাদ যায়। ঐ ধরনে পরের সংরক্ষণে পুরোনো সারি সরবে। নিষ্ক্রিয় ইভেন্টের জন্য retention job বাকি। অর্ডারের সময় পুনরায় stock ও expiry পরীক্ষা, সংরক্ষণ সরানো এবং বুকিং একই লেনদেনে। একই DB session ভাগ করা PGlite-এর পাশাপাশি staging-এ দুই স্বাধীন সংযোগের পরীক্ষা প্রয়োজন।

## ব্যাচ ৩৯

[হোমপেজের সীমা](../prisma/migrations/20261225000100_home_slot_capacity/migration.sql) আলাদা টেবিল। নীতি অনুপস্থিত থাকলে বিদ্যমান default। প্রথম পরিবর্তনে একই slot-এর row lock ব্যবহার করে সীমা, সংখ্যা ও ক্রম যাচাই। schema replay ২০৩ migration, ১৪টি নথিভুক্ত পার্থক্য, exit 0। কোনো পুরোনো placement মুছে ফেলা হয়নি।

## ব্যাচ ৪৮ • BOZ-28

[স্থানীয় পরীক্ষা](../scripts/boz-mongo-rehearsal.mjs) নিজস্ব PGlite-এ প্রকল্পের Prisma schema থেকে টেবিল বানায়। মূল অ্যাপ বা উৎপাদনের URL গ্রহণ করে না। Windows-এ আলাদা টুল ডিরেক্টরিতে পরীক্ষার নির্ভরতা রাখা হয়েছে। প্রথমবার স্থানীয় সার্ভারের বাইনারি ডাউনলোড লাগে।

```powershell
npm.cmd install --prefix var/boz-mongo-tools --ignore-scripts --no-audit --no-fund mongodb@6.22.0 mongodb-memory-server-core@10.4.3
node scripts/boz-mongo-rehearsal.mjs
```

২৫ ডিসেম্বর ২০২৬-এ exit 0। MongoDB ৭.০.২৪, কেবল loopback, অস্থায়ী এক সদস্যের replica set। নয়টি টেবিলের ১২টি রেকর্ড। user ৩, account ১, session ১, project ১, festival ১, festival_category ১, submission ১, wallet_adjustment ২ এবং organizer_transaction ১।

1. SQL-এ কৃত্রিম সারি, array, Unicode, তারিখ, অর্থ ও ID থেকে BSON। মূল string ID থেকে _id ও numeric থেকে Decimal128।
2. প্রতিটি সম্পূর্ণ document, সংশ্লিষ্ট user, festival, category ও project, unique submission এবং Better Auth-এর স্থানীয় password verification ও session মেয়াদ মেলানো হয়েছে। দুটি adjustment-এর যোগফল ১০.০১।
3. একই transaction-এ ঋণ ও adjustment পরিবর্তন বাতিল করে আবার সব মিলেছে।
4. মেমরিতে BSON থেকে নতুন database-এ পুনরুদ্ধার ও পুনঃপরীক্ষার পর মূল SQL সারি অপরিবর্তিত। শেষে পরীক্ষার server বন্ধ।

এটি সীমিত নমুনা। অন্য টেবিল, পূর্ণ foreign key ও cascade নীতি, বড় ফাইল, raw SQL, production adapter, প্রকৃত sign-in flow, সহাবস্থানকালে নতুন লেখার সমন্বয় ও স্বাধীন ব্যাকআপ যাচাই বাকি। পূর্ণ সমতা, অনুমোদিত রক্ষণাবেক্ষণের সময় এবং আলাদা ক্লাস্টারে পুনরুদ্ধার যাচাই না হওয়া পর্যন্ত PostgreSQL-ই চালু থাকবে। পরিবর্তনের আগের snapshot রেখে নতুন লেখার হিসাব মেলাতে হবে। অমিল হলে লেখা স্থগিত করে আগের অ্যাপ ও উৎসে ফিরতে হবে।

## ব্যাচ ৫১–৫৫

কোনো নতুন migration নেই। Verification-এর নতুন OTP রেকর্ডে প্রতি ইমেইলের স্থির ID, র‌্যান্ডম nonce, প্রচেষ্টার সংখ্যা ও HMAC। একবার ব্যবহারযোগ্য প্রমাণের digest আলাদা। VideoAsset-এর মালিকানা বদল ও User-এর quota একই transaction-এ। পূর্বের ডেটা অপরিবর্তিত।

ব্যাচ ৫৬-এ বিচ্ছিন্ন ডেটাবেসে ২০৩টি migration পুনরায় চালিয়ে পুরোনো সারি ও মেরামতের পরে দৃশ্যমানতা বজায় থাকার পরীক্ষা পাস। আগের ১৪টি অমিল অপরিবর্তিত।

ব্যাচ ৫৮-এ অতিথির checkout-এর OTP একই Verification টেবিলে আলাদা উদ্দেশ্য ও চাবি দিয়ে লেখা হয়। পুরোনো স্বল্পমেয়াদি কোড পড়া হবে না। নতুন কোড নিতে হবে। schema অপরিবর্তিত।

## ব্যাচ ৫৯ • স্থানীয় UI ডেটাবেস

পুরোনো UI snapshot-এ Prisma ইতিহাস ছিল না। ২০২৬-১২-২৪-এর ০০১০০–০০৪০০, ০০৬০০, ০০৭০০ ও ২০২৬-১২-২৫-এর ০০১০০ এক লেনদেনে যোগ হয়েছে। ০০৫০০-এর কাঠামো আগেই ছিল। ৬ টেবিল, ৪ কলাম যোগের পরে datamodel-এর তুলনায় অনুপস্থিত কলাম বা ভিন্ন udt_name নেই। scripts/preview-schema.mjs কেবল পরিচিত স্থানীয় snapshot-এর জন্য। মূল মাইগ্রেশন রিপোর্টের ১৪ পার্থক্যের পরিমাপ পৃথক।
