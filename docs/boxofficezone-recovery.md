# BoxOfficeZone local recovery and MongoDB staging

## Verified snapshot from 26 December 2026 (post-Batch 76 + MongoDB Atlas staging import)

Latest verified post-Batch 76 archives (includes the 4 new `platform_setting` policy columns from `20261226000100_commercial_policy_controls`; taken with `dev:ui` cleanly stopped):

| File under `var/backups/` | Contents |
|---|---|
| `physical-2026-12-26T11-25-46-475Z.boz` | Fresh raw `var/ui-postgres` directory archive (1,758 files, 8,064,704 B) |
| `preview-2026-12-26T11-25-52-235Z.boz` | Fresh verified SQL snapshot (159 tables, 903 rows, 177 FKs, 2 sequences, 0 uploads, 57,619 B) |
| `mongo-2026-12-26T11-26-30-311Z.boz` | Fresh verified MongoDB 7.0.24 BSON archive (159 collections, 903 docs, 298 indexes, 2 sequences, 86,184 B) |

Verified remote MongoDB Atlas staging imports (26 December 2026; credentials NOT stored in repository or `.env.mongodb.local` — owner advised to rotate the chat-shared password immediately):

| Staging Database (separate, unmerged) | Source Archive | Readback Result |
|---|---|---|
| `boz_stage_342f63060d23483fcedc3741` | `mongo-2026-12-26T11-26-30-311Z.boz` | `PASS MongoDB readback { tables: 159, total: 903, indexes: 298 }` |
| `boz_stage_61e3510ba93033638006fddf` | `mongo-old-2026-12-25T16-20-29-528Z.boz` | `PASS MongoDB readback { tables: 159, total: 28, indexes: 298 }` |

Note: The live application still runs on Prisma 7 + PostgreSQL (`DATABASE_URL`). Do NOT swap `DATABASE_URL` to MongoDB until repository adapter migration, FK/transaction parity, expiring copied sessions/reset tokens, and rollback rehearsal are complete. Raw `physical-*.boz`, `legacy-*.boz`, and `preview-*.boz` archives remain local/portable encrypted files (not BSON collections).

## Verified snapshot from 25 December 2026 (Batch 75 refreshed)

Only the local development data under `var/ui-postgres` and the older `var/ui-postgres-hub-backup` were accessible. No production server, historical cloud export or remote media was copied. The current snapshot contains 18 user records, 16 festivals and 36 ticket types. It has zero files in `public/uploads`. Media links do not contain the corresponding remote files. Keep these archives private. Login material and personal information can be present.

Latest verified Batch 75 archives (after stopping `dev:ui` cleanly; ports `3000` and `55439` closed):

| File under `var/backups/` | Contents |
|---|---|
| `physical-2026-12-25T20-10-18-508Z.boz` | Fresh raw `var/ui-postgres` directory archive (1,758 files, 8,011,389 B) |
| `preview-2026-12-25T20-11-20-357Z.boz` | Fresh verified SQL snapshot (159 tables, 903 rows, 177 FKs, 2 sequences, 0 uploads, 57,498 B) |
| `mongo-2026-12-25T20-12-25-245Z.boz` | Fresh verified MongoDB 7.0.24 BSON archive (159 collections, 903 docs, 298 indexes, 2 sequences, 86,031 B) |

Previous Batch 60–61 archives retained untouched:

| File under `var/backups/` | Contents |
|---|---|
| `physical-2026-12-25T16-13-26-476Z.boz` | Original current PGlite files before restart |
| `legacy-2026-12-25T16-11-48-283Z.boz` | Original older PGlite files |
| `preview-2026-12-25T16-14-04-528Z.boz` | Verified current SQL snapshot with schema, types and sequences |
| `preview-old-2026-12-25T16-16-14-551Z.boz` | Older copy upgraded only in memory and verified separately |
| `mongo-2026-12-25T16-20-09-292Z.boz` | Current 903 documents |
| `mongo-old-2026-12-25T16-20-29-528Z.boz` | Older 28 documents, possible overlap with current data |

(Note: `physical-2026-12-25T20-09-54-032Z.boz` is an earlier same-session raw snapshot from 20:09Z; `20-10-18-508Z` is the latest verified pair.)

The encrypted copies in `%LOCALAPPDATA%\BoxOfficeZone\Backups` are on this same computer. The default AES-GCM archive key requires this Windows profile via DPAPI. Before a Windows reinstall, account change or moving computers, make portable copies with a long unique passphrase kept separately in a password manager. Copy those encrypted files to owner-controlled off-device storage. The following PowerShell prompts locally and clears the process variable on exit. Do not paste passwords, URIs, archives or their contents into chat, Git or logs.

```powershell
$secret = Read-Host "New backup passphrase, minimum 20 characters" -AsSecureString
try {
  $env:BOZ_BACKUP_PASSPHRASE = [System.Net.NetworkCredential]::new("", $secret).Password
  Get-ChildItem -LiteralPath var/backups -Filter *.boz | Where-Object { $_.Name -notlike "*-portable.boz" } | ForEach-Object {
    node scripts/boz-backup.mjs portable $_.FullName
    if ($LASTEXITCODE -ne 0) { throw "Portable export failed" }
  }
} finally {
  Remove-Item Env:BOZ_BACKUP_PASSPHRASE -ErrorAction SilentlyContinue
  $secret.Dispose()
}
```

## Refresh after edits

Prefer a quiet, cleanly stopped local preview for snapshots. The file check detects changes between two reads but does not lock concurrent writers. Use the project root and local Windows Node installation. Only open archives created by the owner. The verifier executes archived schema SQL in a disposable instance. All operations are in memory and the archive decoder caps expanded content at 512 MiB. Keep larger media backups separate. Restore files only into a separate recovery directory after validating their paths. No script replaces the running database.

```powershell
node scripts/boz-backup.mjs physical
node scripts/boz-backup.mjs save
node scripts/boz-backup.mjs verify var/backups/preview-2026-12-25T20-11-20-357Z.boz
node scripts/boz-mongo.mjs rehearse var/backups/preview-2026-12-25T20-11-20-357Z.boz
node scripts/boz-mongo.mjs inspect var/backups/mongo-2026-12-25T20-12-25-245Z.boz
node --test scripts/boz-archive.test.mjs
```

`inspect` prints only non-secret archive counts (`kind`, `source`, `at`, `collections`, `documents`, `indexes`, `sequences`) without connecting to any remote server or printing user/login records.

Substitute the freshly generated filename for new data. `save` also collects local files in `public/uploads` and `var/private-projects` in the SQL archive. The Mongo archive contains database records and metadata only. Use `legacy` and `older-copy` for the other directory. Future refreshes require fresh verification. On a new workstation install the separate tools with `npm.cmd install --prefix var/boz-mongo-tools --ignore-scripts --no-audit --no-fund mongodb@6.22.0 mongodb-memory-server-core@10.4.3` and provision the verified MongoDB 7.0.24 binary in `var/boz-mongo-tools/bin` as in `scripts/boz-mongo-rehearsal.mjs`. Rehearsal disables runtime download.

## Optional dedicated staging import

The app stays on its existing PostgreSQL adapter. Never replace `DATABASE_URL` with a MongoDB URI. No copying happens on login, connection or startup. Use only an approved private staging cluster authorized to hold this data. Restrict network access and use a dedicated temporary account with permission to create a new database, collections and indexes, insert, read and update records. Set `BOZ_MONGODB_URI` locally in ignored `.env.mongodb.local` to an authenticated `mongodb+srv://` or `mongodb://` address. Use percent-encoded credentials, admin authentication and no database path or query options. TLS is required. After approval run once for the selected snapshot.

```powershell
try {
  $env:BOZ_STAGE_CONFIRM = "IMPORT_NEW_STAGING_DB"
  node scripts/boz-mongo.mjs import var/backups/mongo-2026-12-25T20-12-25-245Z.boz
  if ($LASTEXITCODE -ne 0) { throw "Quarantine incomplete staging database" }
} finally {
  Remove-Item Env:BOZ_STAGE_CONFIRM -ErrorAction SilentlyContinue
}
```

Each run generates a new `boz_stage_*` database, leaves existing databases alone and verifies every BSON document. Use only a database whose `_boz_import` status shows `complete: true`, 159 tables, 903 total and 298 indexes for this current archive. Do not merge the older snapshot automatically. Failed remote runs may leave an incomplete database for operator review. (Two separate verified imports were completed on 26 December 2026 — see top section; do not commit or store exposed credentials.)

SQL primary keys are preserved as fields and mapped to `_id` including composite keys. Numeric amounts use Decimal128, timestamps use UTC milliseconds and binary fields stay binary. MongoDB does not enforce PostgreSQL foreign keys, sequences or relational behavior. The index mapping covers key lists and uniqueness, with typed partial uniqueness for nullable SQL keys. The application still needs repository changes, transactional and authorization tests, independent rollback rehearsal and a write-free final snapshot before any cutover. Expire copied sessions and reset tokens before any new service uses the data.
