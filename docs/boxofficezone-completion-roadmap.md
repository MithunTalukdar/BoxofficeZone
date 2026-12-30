# BoxOfficeZone — সম্পূর্ণ বকেয়া ও আংশিক কাজের ব্যাচ রোডম্যাপ (Batch 130–141)

**তারিখ:** 2026-12-30  
**উৎস:** ৭টি Word রিকোয়ারমেন্ট ডকুমেন্টের সরাসরি সোর্স-কোড অডিট  
**চূড়ান্ত যাচাই (`task-7736`):** **`ESLint: 0 errors`** · **`tsc --noEmit: exit 0`** · **`boz-access.test.ts` + `boz-email.test.ts`: `41/41 pass` (`2.36s`)**

---

## ব্যাচ তালিকা (A-to-Z — সব কোড ব্যাচ সম্পন্ন)

| ব্যাচ | শিরোনাম | সম্পর্কিত ডকুমেন্ট | অবস্থা | সম্পন্ন কাজ ও প্রমাণ |
|---|---|---|---|---|
| **Batch 130** | Quick Policy, UI, BoxOffice Verification & Terminology Parity | Doc 4 (`#1, #7, #22, #44, #46`), Doc 5 (`/services`) | `done` | `FestivalCard.tsx` থেকে `Academy Awards Qualify` ব্যাজ সরানো; `SUBMISSION_FEE_DEFAULTS` `10% → 9%`; `planFeatureDefaults.ts` `9%`; `OrgPublishVerificationModal.tsx` বাধ্যতামূলক acknowledgement চেকবক্স; `"filmmakers"` → `"creators & submitters"`; `/services` পেজ + ১২ ভাষা ডিকশনারিতে `footer.services` + Public Footer লিংক; BoxOffice (`source: "checkout"`) এক্সক্লুশন `payouts.ts:106–107` যাচাইকৃত |
| **Batch 131** | Dashboard Missing Views & Home Project Spotlight | Doc 1, Doc 4 (`#21, #24`) | `done` | Creator `MyProfilePanel.tsx`; Creator `CreatorOffersPanel.tsx`; Creator Finance ৪-KPI `Overview` স্ট্রিপ (`TransactionsPanel.tsx`); Home `ProjectSpotlight.tsx` + `/api/v1/home/project-spotlight` |
| **Batch 132** | Workshop Visual QR, Downloadable e-Ticket & PDF Certificate | Doc 2 | `done` | `qrcode` + `@types/qrcode` ইনস্টল; `src/lib/workshops/pdf.ts`, `QrCodeImage.tsx`, `CertificateDownloadButton.tsx`; `WorkshopDetailClient.tsx`-এ ভিজ্যুয়াল QR + `Download e-Ticket PDF`; `/workshops/verify/[certNumber]` পেজে QR + ৯টি ফিল্ড + `Download Certificate PDF` |
| **Batch 133** | Workshop Emails, OTP Verification, Reminders & Gateway Wiring | Doc 2 | `done` | Unified 600px `workshopBookingConfirmedEmail` ও `workshopReminderEmail`; OTP ভেরিফিকেশন (`/api/v1/workshops/otp/send`, `/verify`, `email-proof.ts`); PayPal/Razorpay অর্ডার তৈরি ও ক্যাপচার/ভেরিফাই রুট (`/api/v1/workshops/[slug]/paypal`, `/razorpay`); `workshop-reminders` ২৪-ঘণ্টার ক্রন; `attendance/route.ts`-এ অটো-সার্টিফিকেট ইস্যু হুক |
| **Batch 134** | GST / Tax Invoice Request & Generation System | Doc 2, Doc 3, Doc 4 (`#14`) | `done` | প্রথম রসিদ নন-GST রাখা; `src/lib/gst.ts`, `src/lib/gst-invoice-pdf.ts`, `/api/v1/gst-requests`, `/api/v1/admin/gst`, `AdminGstPanel.tsx`, Creator `TransactionsPanel.tsx`-এ `"GST Invoice"` রিকোয়েস্ট মডাল |
| **Batch 135** | Direct Document Uploads, Previews & Sharp Compression | Doc 7, Doc 4 (`#37`) | `done` | `src/lib/project-doc-upload.ts`, `/api/v1/projects/upload-doc` (`PDF, DOC, DOCX, FDX, FOUNTAIN, TXT, RTF, MP3, WAV, AAC, FLAC, M4A, JPG, PNG, WEBP, MP4, MOV`); `project-media-link.ts`-এ `document` ধরন; `local-media.ts` ও `storage.ts`-এ `sharp` WebP কম্প্রেশন (Hostinger লোকাল ডিস্ক) |
| **Batch 136** | 30-Day Soft-Delete Trash Bin (Projects & Festivals) | Doc 4 (`#39`) | `done` | `src/lib/server/trash.ts`, `/api/v1/admin/trash`, `AdminTrashPanel.tsx` (৩০-দিনের রিকভারি + Super Admin permanent delete + দৈনিক অটো-পার্জ ক্রন, PostgreSQL + MongoDB নিরাপদ `boz-store.ts` ভিত্তিক) |
| **Batch 137** | Super Admin Power Tools: Clone Festival, Fraud Engine & Bulk Import | Doc 3 | `done` | `/api/v1/admin/festivals/[id]/clone` (`draft` কপি, লাইভ বুকিং বাদ); `src/lib/server/fraud-detection.ts` ও `/api/v1/admin/fraud`; `/api/v1/admin/bulk-import` (`CSV/XLSX` dry-run + commit) |
| **Batch 138** | Super Admin Security: IP Tracking/Blocking & AES-256 Vault | Doc 3 | `done` | `src/lib/server/crypto-vault.ts` (AES-256-GCM); `src/lib/server/ip-security.ts` ও `/api/v1/admin/ip-security` (নিজ IP লকআউট সুরক্ষাসহ); `.env.example`-এ `BOZ_ENCRYPTION_KEY=` প্লেসহোল্ডার |
| **Batch 139** | Growth & Analytics: Affiliates, Smart Category AI, Heatmap & Multi-Currency Table | Doc 3, Doc 4 (`#48`) | `done` | `/api/v1/admin/affiliates`, `/api/v1/public/affiliate-click`; `/api/v1/projects/suggest-category` (লোকাল ক্লাসিফায়ার); `CountryHeatmapCard.tsx` (`SubmissionsTicketsTab.tsx`-এ); `/api/v1/admin/currency-prices` ও `AdminOperationsSuitePanel.tsx` |
| **Batch 140** | Remaining 5 Cron Jobs & Admin DB Backup / Export UI | Doc 3 | `done` | `src/lib/server/admin-crons.ts` + ৫টি নতুন `/api/cron/*` রুট (`inactive-organizer-reminders`, `expired-festivals-archive`, `daily-cleanup`, `payment-reconciliation`, `bulk-email-queue`) `src/instrumentation.ts`-এ যুক্ত; `/api/v1/admin/backup` (পাসওয়ার্ড/টোকেন বাদে SHA-256 চেকসামসহ JSON ব্যাকআপ ও dry-run ভ্যালিডেটর) |
| **Batch 141** | Final Integration Check & Owner Handoff | সব ৭টি ডক | `done` | সব ৭টি Prisma ফিল্ড ও RBAC অসঙ্গতি সংশোধন; `ESLint: 0 errors`, `tsc --noEmit: exit 0`, `boz-access.test.ts` + `boz-email.test.ts`: `41/41 pass`; `HANDOFF.md` ও রোডম্যাপ আপডেট *(Production `next build` এবং লাইভ স্যান্ডবক্স/ব্রাউজার E2E মালিকের `.env` কী বসানোর পর চালানো হবে)* |

---

## নোট: নন-মাইগ্রেশন `boz-store.ts` আর্কিটেকচার
`src/lib/server/boz-store.ts` বিদ্যমান `Verification` টেবিলের নেমস্পেসড (`boz-kv:<ns>:<key>`, `expiresAt: 2099-12-31`) রেকর্ড ব্যবহার করে — তাই কোনো লাইভ Prisma মাইগ্রেশন ছাড়াই PostgreSQL ও MongoDB (`BOZ_DB_DRIVER=mongodb`) উভয় মোডে ১০০% স্থায়ী ডেটা সংরক্ষণ কাজ করে।

## মালিকের পক্ষ থেকে যা লাগবে (কোডের বাইরে আটকে থাকা আইটেম)

1. **Doc 3 প্রাইসিং চূড়ান্ত সিদ্ধান্ত:** Festival/Creator Pro বনাম Premium-এর সঠিক মাসিক ও বার্ষিক দাম (ডকে Festival Premium `\$49/yr < Pro \$79/yr` ও Creator-এ `\$29/yr` বনাম `\$79/yr` দ্বন্দ্ব রয়েছে; আপাতত কোডের দাম অপরিবর্তিত এবং Super Admin থেকে পরিবর্তনযোগ্য)।
2. **লাইভ/স্যান্ডবক্স API কী (`.env`):** PayPal, Razorpay, Resend, Bunny Stream/Storage, Google OAuth, এবং `BOZ_ENCRYPTION_KEY` (৩২+ ক্যারেক্টার)।
3. **আইনি ও কনটেন্ট অনুমোদন:** Project Rent/Sale দ্বিপাক্ষিক escrow চুক্তি (`#2`), Footer Policy টেক্সট (`#25`), Help Center / FAQ চূড়ান্ত লেখা (`#50`)।
4. **ইনফ্রাস্ট্রাকচার ও নিরাপত্তা:** Hostinger VPS ডোমেইন ট্রান্সফার ও CDN (`#5, #27`), এবং MongoDB Atlas ক্রেডেনশিয়াল রোটেশন।
