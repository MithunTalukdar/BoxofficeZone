# BoxOfficeZone • পূর্ণ MongoDB মাইগ্রেশন পরিকল্পনা (Zero-Bug Cutover)

তারিখ: ২৬ ডিসেম্বর ২০২৬  
শাখা: `work/boz-master`  
বর্তমান লাইভ অ্যাপ: PostgreSQL 16 + Prisma `7.8.0` (`@prisma/adapter-pg`) — **Phase 6 পাস না করা পর্যন্ত সম্পূর্ণ অক্ষত থাকবে**।

## ১. কেন এই পরিকল্পনা ও আর্কিটেকচার বেছে নেওয়া হয়েছে

- অফিসিয়াল `prisma.io` ডকুমেন্টেশন অনুযায়ী **Prisma ORM 7-এ MongoDB সাপোর্ট নেই**।
- তাই পুরোনো Prisma 6-এ downgrade না করে **Native `mongodb` driver (`6.x`) + Better Auth `mongodbAdapter` (`node_modules/better-auth/dist/adapters/mongodb-adapter` ইতিমধ্যেই উপস্থিত) + MongoDB Atlas Replica Set ACID transactions** ব্যবহার করাই সবচেয়ে নিরাপদ, বাগ-মুক্ত ও দীর্ঘমেয়াদে টেকসই পথ।
- কোডবেসের প্রকৃত পরিধি (সদ্য মাপা):
  - **`159`** Prisma মডেল (`177` foreign keys)
  - **`481`** API রুট (`src/app/api/**/route.ts`)
  - **`660`** ফাইলে `prisma.` কল (`503` ফাইলে `@/lib/auth`, `61` ফাইলে `@/generated/prisma`)
  - **`68`** ফাইলে `$transaction`
  - **`37`** ফাইলে `$queryRaw` / `$executeRaw`
  - **`25`** ফাইলে (`33` লাইন) PostgreSQL `SELECT ... FOR UPDATE` row-level lock

## ২. বাগ-মুক্ত MongoDB অপারেশনের বাধ্যতামূলক নিয়ম

1. **String `_id` = মূল SQL PK** (ইতিমধ্যেই `scripts/boz-mongo.mjs` নিশ্চিত করে) — ফলে সব foreign key, booking ref, Better Auth session ও audit trail 1:1 মেলে।
2. **অর্থের সব কলাম `Decimal128`** — কখনো JS floating-point `Number` নয় (`toCents` / `centsToDecimal128` ব্যবহার করে প্রতিটি লেখায় ঠিক `0.01` নির্ভুলতা)।
3. **Replica Set ACID Transaction (`withMongoTx`)** — `readConcern: "snapshot"`, `writeConcern: "majority"`, এবং `TransientTransactionError` / `UnknownTransactionCommitResult`-এ স্বয়ংক্রিয় retry।
4. **`FOR UPDATE`-এর বদলে `lockUserInTx`** — প্রতিটি wallet/payout/prize লেনদেনে `"user"` ডকুমেন্টের `_bozLockVersion` ইনক্রিমেন্ট করে WiredTiger write-conflict serialization নিশ্চিত করা।
5. **DB-level Partial Unique Replay Indexes** — `submission`, `creator_earning`, `marketing_booking`, `donation`, `invite_credit_purchase`, `membership_subscription`, `organizer_streaming_plan` ও `ticket_order`-এ `paypalCaptureId` ও `razorpayPaymentId`-এর ওপর `{ $type: "string" }` শর্তে unique index (দুই ভিন্ন ইউজার একই মিলিসেকেন্ডেও একই payment ID replay করতে পারবে না)।
6. **আলাদা Staging DB** — বর্তমান `903`-ডক কপি (`boz_stage_342f63060d23483fcedc3741`) এবং পুরোনো `28`-ডক কপি (`boz_stage_61e3510ba93033638006fddf`) কখনো merge করা হবে না।

## ৩. ছয় ধাপের রোডম্যাপ

| ধাপ | কাজের পরিধি | অবস্থা | যাচাইয়ের মানদণ্ড |
|---|---|---|---|
| **Phase 1 (Batch 94)** | Core MongoDB runtime (`scripts/boz-mongo-runtime.mjs`) — `Decimal128` math, `withMongoTx`, `lockUserInTx`, `adjustWalletInTx`, `awardPrizeInTx`, `approveCreatorPayoutInTx`, `rejectCreatorPayoutInTx`, `ensurePaymentReplayIndexes`, `getSuperAdminOverview`, `runBucketedAgg` (`$dateTrunc`) | **সম্পন্ন (Batch 94)** | আসল `mongo-*.boz` (`159` collections, `903` docs) MongoDB `7.0.24` Replica Set-এ রিস্টোর করে **`8/8` পাস** (`13.86s`) |
| **Phase 2 (Batch 95)** | Root `package.json`-এ `mongodb@6.22.0` + `src/lib/mongodb/` (`decimal`, `client`, `indexes` — `relaxLegacyIdIndex` ফিক্সসহ, `auth-repo` — **Better Auth `mongodbAdapter`** + RBAC + ActivityLog, `finance-repo` — wallet/prize/payout/debt-settle/ticket-oversell, `admin-analytics-repo` — overview/`$dateTrunc`/reconciliation) + Super Admin `/api/v1/admin/mongodb/health` | **কোর সম্পন্ন (Batch 95)** | `6/6` MongoDB `7.0.24` Replica Set (`16.18s`, 2x signup + 2x signin + RBAC + 5x oversell + debt settle + reconciliation), `tsc` `exit 0`, `365/365` build, `120/120` IT |
| **Phase 3 (Batch 96)** | সম্পূর্ণ **Financial Core** repository (`src/lib/mongodb/checkout-repo.ts`: টিকেট hold/availability/expired release, submission batch claim, marketing booking, donation, invite credits, streaming plan, refund decisions, organizer payouts, `PlatformSetting` policies) + `ticket_order.total` ফিক্স | **Repository কোর সম্পন্ন (Batch 96)** | MongoDB `7.0.24` Replica Set **`7/7` পাস** (`17.99s`) — oversell, double-spend, replay, double-refund ও double-payout `0` |
| **Phase 4 (Batch 96)** | **Super Admin analytics ও Role summaries** (`src/lib/mongodb/admin-analytics-repo.ts`: ১০-সিরিজ `getSuperAdminAnalyticsSuite`, `getOrganizerDashboardSummary`, `getCreatorDashboardSummary`, `reconcileSuperAdminLedger`) + `/api/v1/admin/mongodb/health` | **Repository কোর সম্পন্ন (Batch 96)** | `ticket_order.total`, role isolation ও `0` reconciliation issue যাচাইকৃত |
| **Phase 5 (Batch 97)** | **Catalog, Privacy, Publishing, Judging, Notifications, Support, Screening, Reviews ও Video Cleanup** (`src/lib/mongodb/catalog-repo.ts` + ১১টি নতুন index `indexes.ts`-এ) | **Repository কোর সম্পন্ন (Batch 97)** | MongoDB `7.0.24` Replica Set **`7/7` পাস** (`16.75s`) + Phase 2 index idempotency **`6/6` পাস** (`14.91s`) |
| **Phase 6 (Runtime Switch & Cutover)** | ৪৮১টি API রুটকে runtime driver switch (`BOZ_DB_DRIVER=mongodb`) দিয়ে `src/lib/mongodb/*`-এ যুক্ত করা, Atlas live connection, Sandbox PayPal/Razorpay/Bunny/Google/Resend যাচাই, Dual-read Shadow Parity, Final Freeze Import, Copied session expire ও Rollback Rehearsal | **মালিকের Atlas URI ও Sandbox কী-এর পর** | `120/120` MongoDB parity + `0` error + live health/payout/payment যাচাই |

## ৪. মালিকের দিক থেকে যা এখন প্রয়োজন

1. **জরুরি নিরাপত্তা**: আগে চ্যাটে শেয়ার করা **MongoDB Atlas পাসওয়ার্ড rotate** করুন এবং নতুন URI শুধু লোকাল `.env.mongodb.local` ফাইলে (`BOZ_MONGODB_URI=mongodb+srv://...`, কোনো DB নাম বা `?query` ছাড়া) রাখুন।
2. **Root `mongodb` dependency অনুমোদন**: Phase 2 (`src/lib/mongodb/`) শুরু করতে `package.json`-এ `mongodb@6.22.0` যোগ করার অনুমতি দিন (এখন এটি কেবল `var/boz-mongo-tools/`-এ আলাদা আছে)।
3. **যেকোনো অতিরিক্ত PostgreSQL ফাইল**: `.sql`/`.dump` ফাইলগুলো `D:\boxofficezone-master\var\pg-import\` ফোল্ডারে রেখে পথটা জানান — আলাদা staging DB-তে আমদানি ও readback যাচাই করা হবে।
4. **Sandbox কীসমূহ**: [boxofficezone-inputs.md](boxofficezone-inputs.md) অনুযায়ী `.env.development.local`-এ বসান (`PAYPAL_ENV=sandbox`, `rzp_test_...`, Bunny, Google, Resend, `CRON_SECRET`)।
5. **Off-device portable ব্যাকআপ**: [boxofficezone-recovery.md](boxofficezone-recovery.md) অনুযায়ী ২০+ অক্ষরের passphrase দিয়ে তৈরি করুন (`portableCount: 0`)।
