# BoxOfficeZone — GitHub → Hostinger VPS (সম্পূর্ণ MongoDB, PostgreSQL ছাড়া) গাইড

এই গাইডে **Batch 129 (MongoDB Phase 6 Runtime Switch)**-এর পর কীভাবে আপনার প্রজেক্টটি **PostgreSQL ছাড়াই শুধু MongoDB Atlas** দিয়ে GitHub থেকে Hostinger VPS-এ ফ্রেশভাবে লাইভ করবেন তা ধাপে ধাপে দেওয়া হলো।

> **গুরুত্বপূর্ণ নিরাপত্তা সতর্কতা:**
> - আগে চ্যাটে শেয়ার করা **MongoDB Atlas পাসওয়ার্ড অবশ্যই বদলে (rotate) নিন**।
> - কোনো `.env*` ফাইল, পাসওয়ার্ড, বা API Secret কখনো GitHub-এ পুশ করবেন না বা চ্যাটে পেস্ট করবেন না।
> - লাইভ সার্ভারে আগের `/var/www/boxofficezone/.env.local` ও `public/uploads` এবং একটি ফুল ব্যাকআপ আগে রেখে তবেই সোয়াপ করবেন।

---

## ১. যা পরিবর্তন হয়েছে (Batch 129)

- **Prisma → Native MongoDB Runtime Engine** (`src/lib/mongodb/prisma-mongo-adapter.ts`): `170`টি মডেল (`Workshop` সহ), রিলেশন (`include`/`select`/`_count`), `Decimal128` ↔ `Prisma.Decimal`, callback ও batch ACID `$transaction`, `onDelete: Cascade`/`SetNull`, এবং `P2002`/`P2025` এরর সাপোর্ট।
- **Raw SQL Bridge** (`src/lib/mongodb/raw-sql-mongo.ts`): সব `63`টি raw SQL প্যাটার্ন (`FOR UPDATE` WiredTiger write-conflict lock, phone alias login, `home_slot_capacity`, monotonic tracking code, `array_replace`/`array_remove`, `Prisma.sql`/`Prisma.join` analytics, `$queryRawUnsafe` `bucketedAgg`)।
- **Runtime Switch** (`src/lib/auth.ts`):
  - `BOZ_DB_DRIVER=mongodb` দিলে পুরো অ্যাপ ও Better Auth **PostgreSQL ছাড়াই শুধু MongoDB Atlas**-এ চলে!
  - `BOZ_DB_DRIVER` ফাঁকা বা `postgresql` থাকলে আগের মতো PostgreSQL-এ চলে (কোনো রিগ্রেশন নেই)।

---

## ২. GitHub-এ পুশ করার আগে কম্পিউটারে চেক

1. আপনার প্রজেক্টে `.gitignore`-এ `.env*`, `node_modules/`, `.next/`, `var/` বাদ দেওয়া আছে কি না নিশ্চিত করুন।
2. আপনার **নতুন Private GitHub Repo**-তে কোড পুশ করুন:
   ```powershell
   git remote -v
   # নিজের নতুন রিপো হলে:
   git remote set-url origin https://github.com/<আপনার-ইউজার>/<আপনার-রিপো>.git
   git add -A
   git status   # অবশ্যই নিশ্চিত হোন কোনো .env বা var/backup লিস্টে নেই!
   git commit -m "Release: UI upgrades + MongoDB Phase 6 runtime cutover"
   git push -u origin master
   ```

---

## ৩. MongoDB Atlas প্রস্তুত করুন

1. **MongoDB Atlas → Database Access**: আগের ইউজার পাসওয়ার্ড **rotate/নতুন শক্তিশালী পাসওয়ার্ড** দিন।
2. **Network Access**: আপনার Hostinger VPS-এর IP (`200.141.11.220`) Allow-list-এ যোগ করুন।
3. **Database Name**: একটি পরিষ্কার ডাটাবেস নাম বেছে নিন (যেমন `boxofficezone_prod`)।
4. *(যদি আগের PostgreSQL ডাটাবেসের ডাটা MongoDB-তে নিয়ে যেতে চান)*: আগে PostgreSQL থেকে `scripts/boz-mongo.mjs` দিয়ে রিহার্স করে/ইমপোর্ট করে নিন; নতুন/ফ্রেশ শুরু হলে সরাসরি নিচের bootstrap স্ক্রিপ্ট ইনডেক্স তৈরি করে দেবে।

---

## ৪. Hostinger VPS-এ পুরোনোটা সরিয়ে নতুন MongoDB ভার্সন চালু করুন

Hostinger hPanel → **VPS (`200.141.11.220`)** → **Browser Terminal** (বা SSH)-এ ঢুকুন:

### ধাপ ৪.১ — নিরাপদ ব্যাকআপ (১ বার)
```bash
mkdir -p /root/db-backups
cp -a /var/www/boxofficezone /root/boxofficezone-backup-$(date +%Y%m%d)
```

### ধাপ ৪.২ — নতুন ফ্রেশ ফোল্ডারে ক্লোন করুন
```bash
export PATH=$PATH:/root/.bun/bin
rm -rf /var/www/boxofficezone-new
git clone https://github.com/<আপনার-ইউজার>/<আপনার-রিপো>.git /var/www/boxofficezone-new
cp /var/www/boxofficezone/.env.local /var/www/boxofficezone-new/.env.local
cp -a /var/www/boxofficezone/public/uploads /var/www/boxofficezone-new/public/uploads 2>/dev/null || true
```

### ধাপ ৪.৩ — `.env.local`-এ MongoDB চালু করুন
```bash
nano /var/www/boxofficezone-new/.env.local
```
নিচের ৩টি লাইন যোগ/আপডেট করুন (আপনার **নতুন** রোটেট করা Atlas URI দিয়ে):
```env
BOZ_DB_DRIVER=mongodb
MONGODB_URI=mongodb+srv://<USER>:<NEW_PASSWORD>@<CLUSTER>.mongodb.net/
MONGODB_DB_NAME=boxofficezone_prod
```
*(একই সাথে আপনার `RESEND_*`, `GOOGLE_*`, `PAYPAL_*`, `RAZORPAY_*`, `BUNNY_*` কীগুলো ও `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL=https://boxofficezone.com` চেক করে নিন। **সতর্কতা:** `prisma generate`-এর জন্য এখনো `package.json`-এ `prisma` বিল্ড-টাইম টুল আছে, কিন্তু রানটাইমে কোনো PostgreSQL সার্ভার লাগবে না!)*

### ধাপ ৪.৪ — ডিপেন্ডেন্সি, ইনডেক্স ও বিল্ড
```bash
export PATH=$PATH:/root/.bun/bin
cd /var/www/boxofficezone-new
bun install
bunx prisma generate
bunx tsx scripts/boz-mongo-bootstrap.ts
bun run build
```
*(যদি `boz-mongo-bootstrap.ts` `"ok": true` দেখায় এবং `bun run build` সফল হয়, তবেই পরের ধাপে যান!)*

### ধাপ ৪.৫ — পুরোনোটা সরিয়ে নতুনটা লাইভ করুন
```bash
export PATH=$PATH:/root/.bun/bin
mv /var/www/boxofficezone /root/boxofficezone-old-$(date +%Y%m%d)
mv /var/www/boxofficezone-new /var/www/boxofficezone
bunx pm2 restart boxofficezone --update-env
sleep 5
curl -I https://boxofficezone.com/
bunx pm2 logs boxofficezone --lines 40 --nostream
```

---

## ৫. যাচাই ও PostgreSQL বন্ধ করা

লাইভ সাইটে ঢুকে একে একে চেক করুন:
1. সাইন-আপ / সাইন-ইন / সেশন রিফ্রেশ / ২FA
2. Super Admin → `/admin` → **MongoDB Health** কার্ড (`activeDriver: "mongodb"`, `0` reconciliation issue)
3. Festival তৈরি, টিকিট চেকআউট (Sandbox), সাবমিশন ও পেআউট রিভিউ
4. ইমেইল (Resend) ও ভিডিও (Bunny Stream)

**সবকিছু ২৪–৪৮ ঘণ্টা স্থিতিশীলভাবে চললে** এবং আপনার অফ-ডিভাইস ব্যাকআপ নিরাপদ থাকলে, তখনই কেবল চাইলে VPS-এ `systemctl disable --now postgresql` করে PostgreSQL বন্ধ করতে পারবেন।

### রোলব্যাক (কোনো সমস্যা হলে)
```bash
export PATH=$PATH:/root/.bun/bin
mv /var/www/boxofficezone /root/boxofficezone-failed-$(date +%Y%m%d)
mv /root/boxofficezone-old-$(date +%Y%m%d) /var/www/boxofficezone
bunx pm2 restart boxofficezone --update-env
```

---

## ৬. যাচাইয়ের সীমা (সৎ নোট)

- `scripts/boz-mongodb-phase6.test.ts` লোকাল **MongoDB `7.0.24` Replica Set**-এ `7/7 pass` করেছে (CRUD, রিলেশন, `Decimal128`, ACID tx rollback, raw SQL bridge, 5-ওয়ে কনকারেন্ট ওভারসেল রেস, Better Auth signup/signin/session)।
- তবে বাস্তব **MongoDB Atlas** ক্লাস্টার, লাইভ **Resend / PayPal / Razorpay / Bunny / Google** কী এবং সব `497` API রুটের পূর্ণ লাইভ parity চেক এখনো বাকি — প্রথম ডিপ্লয়ের আগে Staging DB-তে চালিয়ে যাচাই করা আবশ্যক।
