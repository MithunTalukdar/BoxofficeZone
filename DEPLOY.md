# DEPLOY.md — Production deploy runbook (for AI agents)

You are an AI coding agent. When the user says anything like "deploy", "push to production",
"commit, push and deploy", or "make it live", execute this runbook top to bottom. Do not
improvise steps. Every phase has a **STOP** condition: if it triggers, stop, report exactly what
you saw, and wait for the user. Never "fix" a STOP condition on your own.

Flow: local commit → push to GitHub → SSH to server → `git pull` → (deps / DB if needed) →
build in a staging copy → swap build into live → restart → verify → report.

---

## 1. Facts

| Thing | Value |
|---|---|
| SSH | `ssh box` (alias in `~/.ssh/config` → `root@200.141.11.220`, key `~/.ssh/id_ed25519`). Always pass `-o BatchMode=yes`. |
| GitHub | `origin` = `soumyashisk/boxofficezone`, branch `master` (only branch deployed) |
| Live app dir | `/var/www/boxofficezone` (git checkout; the running app's cwd) |
| Staging build dir | `/var/www/.build-boxofficezone` (NOT a git repo; rsync copy used only for building) |
| Process manager | PM2, app name `boxofficezone`, config `/var/www/ecosystem.config.js` (`bun start`, port 3000) |
| Web server | Caddy (`/etc/caddy/Caddyfile`) → `localhost:3000`, domain `https://boxofficezone.com`. The `nginx` service is failed/unused — ignore it. |
| Runtime | Bun at `/root/.bun/bin` — **not on PATH in non-interactive SSH**. Prefix every remote command with `export PATH=$PATH:/root/.bun/bin;` |
| Env file | `/var/www/boxofficezone/.env.local` (gitignored). Never print, copy off-server, or commit its values. You may grep it for variable **names**. |
| Database | PostgreSQL 16 on the same server, URL in `.env.local` as `DATABASE_URL`. Schema is applied with `prisma db push` (no migration files are created for new changes). |
| DB backups | `/root/db-backups/` |
| Rollback build slot | `/var/www/boxofficezone/.next.rollback` (previous live build) |

Hard rules:
- **Never edit code on the server.** All changes go local → GitHub → server. The server must never have tracked-file modifications.
- Never `git push --force`, `git reset --hard` on the server, or `git stash` the server's changes, unless the user explicitly says so for that deploy.
- Never run `prisma db push --accept-data-loss`, `--force-reset`, or `prisma migrate reset` without explicit user approval in this conversation.
- Never build inside the live dir (it breaks the running site for minutes). Build in the staging dir.
- Do not delete the old backup folders on the server (`.next.bak-*`, `.next.pre-*`, `.next.prev*`, `/root/backup-*`, `*.tar.gz`) unless the user asks.
- `/root/deploy.sh` is an outdated in-place deploy script. Do not use it.

---

## 2. Phase A — Local: commit and push

Run in the local repo (repo root).

1. `git status` and `git branch --show-current`.
   - **STOP** if the branch is not `master` (ask whether to merge/deploy that branch).
2. `git fetch origin` then `git status -sb`.
   - If behind `origin/master`: `git pull --ff-only origin master`. **STOP** if it is not a fast-forward.
3. Type-check: `npx tsc --noEmit -p .`
   - **STOP** on any error. (If errors are only about a missing Prisma model/field, run `npx prisma generate` and retry once.)
4. Lint only the files you changed: `npx eslint <changed files>`. Don't introduce new errors; pre-existing errors in a file are acceptable.
5. Review `git status --porcelain`. Stage only files that belong to the change (never `.env*`, build output, `*.bak-*`, or files containing secrets/passwords). Then commit with a clear message describing *what and why*, ending with the attribution trailer required by your session instructions.
6. `git push origin master`. **STOP** if rejected (do not force-push).
7. Record the pushed commit: `git rev-parse --short HEAD` → call it `NEW`.

If the user only asked to deploy (no new local changes), skip 5–6 but still confirm local `HEAD` == `origin/master`.

---

## 3. Phase B — Server preflight

```bash
ssh -o BatchMode=yes box 'export PATH=$PATH:/root/.bun/bin; cd /var/www/boxofficezone && git rev-parse --short HEAD && git status --porcelain --untracked-files=no && bunx pm2 jlist >/dev/null && bunx pm2 ls | grep boxofficezone'
```

- Record the first line as `PREV` (currently deployed commit).
- **STOP — server drift** if `git status --porcelain --untracked-files=no` printed any file. Someone changed code directly on the server; pulling could lose or conflict with it. Show the user the file list (`git diff --stat`) and ask how to proceed (usual answer: commit those changes on the server, bring them to local via `git fetch box:/var/www/boxofficezone master`, merge, push, then restart this runbook).
- Untracked files (`??`) are normal there (backup folders etc.) and are fine.
- Note if PM2 shows `boxofficezone` not `online` — report it, but you may continue (the deploy restarts it).

---

## 4. Phase C — Pull and inspect what changed

```bash
ssh -o BatchMode=yes box 'cd /var/www/boxofficezone && git pull --ff-only origin master && git rev-parse --short HEAD && echo "--- changed files:" && git diff --name-only PREV HEAD'
```
(replace `PREV` with the value from Phase B)

- **STOP** if the pull is not a fast-forward or fails.
- Confirm the new HEAD equals `NEW`. If GitHub has more commits than you pushed, list them to the user before continuing.
- From the changed-file list decide:
  - `DEPS` = true if `package.json` or `bun.lock` changed.
  - `SCHEMA` = true if `prisma/schema.prisma` changed.

Check for new environment variables (names only):

```bash
ssh -o BatchMode=yes box 'cd /var/www/boxofficezone && for v in $(git diff PREV HEAD -U0 -- src | grep "^+" | grep -oE "process\.env\.[A-Z0-9_]+" | sed "s/process.env.//" | sort -u); do grep -qE "^$v=" .env.local && echo "ok      $v" || echo "MISSING $v"; done'
```

- **STOP** if any variable is `MISSING`. Tell the user the names; they must add the values to `/var/www/boxofficezone/.env.local` themselves (don't invent values). `NODE_ENV` and other platform-provided variables can be ignored.

---

## 5. Phase D — Dependencies (only if `DEPS`)

```bash
ssh -o BatchMode=yes box 'export PATH=$PATH:/root/.bun/bin; cd /var/www/boxofficezone && bun install'
```
**STOP** on failure.

---

## 6. Phase E — Database (only if `SCHEMA`)

1. Inspect the schema diff and classify it:
   ```bash
   ssh -o BatchMode=yes box 'cd /var/www/boxofficezone && git diff PREV HEAD -- prisma/schema.prisma'
   ```
   - **Additive** (new model, new optional/defaulted column, new index): safe — old running code ignores it.
   - **Destructive** (dropped/renamed column or model, type change, new required column without default, new unique constraint on existing data): **STOP** and explain the impact to the user first.
2. Back up the database (always, before any push):
   ```bash
   ssh -o BatchMode=yes box 'mkdir -p /root/db-backups && cd /var/www/boxofficezone && DB_URL=$(grep -E "^DATABASE_URL=" .env.local | cut -d= -f2- | tr -d "\"") && pg_dump "$DB_URL" -Fc -f /root/db-backups/boxofficezone-$(date +%Y%m%d-%H%M%S)-before-NEW.dump && ls -lh /root/db-backups | tail -1'
   ```
   **STOP** if the dump fails or is 0 bytes.
3. Apply the schema:
   ```bash
   ssh -o BatchMode=yes box 'export PATH=$PATH:/root/.bun/bin; cd /var/www/boxofficezone && bunx prisma db push'
   ```
   **STOP** if it warns about data loss, asks for confirmation, or errors. Do not add `--accept-data-loss`.

### One-off data scripts

If the changed-file list contains a new `scripts/migrate-*.ts`, it is a one-time data fix that must run during this deploy (read its header comment for what it does):

1. Back up the database (step 2 above) if you haven't already in this deploy.
2. Dry run and show the user the count:
   ```bash
   ssh -o BatchMode=yes box 'export PATH=$PATH:/root/.bun/bin; cd /var/www/boxofficezone && bun scripts/<name>.ts --dry-run'
   ```
3. Apply (same command without `--dry-run`). **STOP** on any error.

Run it after any schema push and before the build. Scripts are written to be safe to re-run.

Always (schema changed or not), regenerate the Prisma client — it is gitignored and the build needs it:

```bash
ssh -o BatchMode=yes box 'export PATH=$PATH:/root/.bun/bin; cd /var/www/boxofficezone && bunx prisma generate'
```

---

## 7. Phase F — Build in staging (site stays up)

```bash
ssh -o BatchMode=yes box 'export PATH=$PATH:/root/.bun/bin; set -e; rsync -a --delete --exclude=.git --exclude=".next" --exclude=".next.*" --exclude="*.bak-*" --exclude=var --exclude=public/uploads /var/www/boxofficezone/ /var/www/.build-boxofficezone/ && cd /var/www/.build-boxofficezone && rm -rf .next && bun run build > /root/deploy-build.log 2>&1; echo "BUILD_EXIT=$?"; tail -25 /root/deploy-build.log'
```

- Use a long tool timeout (10 minutes). If your SSH call times out, the build may still be running: check `pgrep -f "next build"` and `tail /root/deploy-build.log` until it finishes; don't start a second build.
- **STOP** unless `BUILD_EXIT=0` and the log shows the route table. Report the errors from `/root/deploy-build.log`. The live site is untouched at this point, so nothing needs rolling back (DB changes from Phase E stay; they were additive).

---

## 8. Phase G — Swap build into live and restart

```bash
ssh -o BatchMode=yes box 'export PATH=$PATH:/root/.bun/bin; set -e; cd /var/www/boxofficezone && test -d /var/www/.build-boxofficezone/.next && rm -rf .next.rollback && mv .next .next.rollback && mv /var/www/.build-boxofficezone/.next .next && bunx pm2 restart boxofficezone --update-env && bunx pm2 ls | grep boxofficezone'
```

`mv` within the same disk is instant, so downtime is only the PM2 restart (a few seconds).

---

## 9. Phase H — Verify

```bash
ssh -o BatchMode=yes box 'export PATH=$PATH:/root/.bun/bin; for i in $(seq 1 30); do c=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/); [ "$c" = 200 ] && break; sleep 2; done; echo "local=$c"; echo "public=$(curl -s -o /dev/null -w "%{http_code}" https://boxofficezone.com/)"; bunx pm2 ls | grep boxofficezone; bunx pm2 logs boxofficezone --lines 40 --nostream 2>&1 | tail -40'
```

Pass criteria — all must hold:
- `local=200` and `public=200`.
- PM2 status `online`, and the restart counter (`↺`) does not keep climbing (run `bunx pm2 ls` again ~20s later and compare).
- No new `Error`/`PrismaClient`/`Cannot find module` lines in the logs after the restart time.
- Feature check: `curl` 1–3 URLs touched by this change (public pages → expect 200; authenticated API routes → expect 401, not 500). Example: `curl -s -o /dev/null -w "%{http_code}" https://boxofficezone.com/api/v1/dashboard-banners?dashboard=creator`.

If any check fails → Phase I (rollback) immediately, then report.

---

## 10. Phase I — Rollback (only on failed verification)

```bash
ssh -o BatchMode=yes box 'export PATH=$PATH:/root/.bun/bin; set -e; cd /var/www/boxofficezone && rm -rf .next.failed && mv .next .next.failed && mv .next.rollback .next && bunx pm2 restart boxofficezone --update-env && sleep 5 && curl -s -o /dev/null -w "local=%{http_code}\n" http://localhost:3000/'
```

- This restores the previous build. The git checkout stays on the new commit; that's acceptable short-term because the running build is what matters. Tell the user the code on the server is ahead of the running build.
- Database changes are **not** rolled back automatically. If the user wants that, restore from the dump in `/root/db-backups/` only with their explicit go-ahead (`pg_restore --clean -d "$DB_URL" <file>`).
- Collect evidence for the user: `tail -80 /root/deploy-build.log` and `bunx pm2 logs boxofficezone --lines 80 --nostream`.

---

## 11. Report to the user

Keep it short:
- Deployed `PREV` → `NEW` (commit subjects).
- Whether deps were installed, whether the DB schema was pushed (and the backup file name).
- Verification results (local/public status codes, PM2 status, feature URLs checked).
- Anything skipped, any warnings, and any follow-up the user must do (e.g. missing env vars).

---

## 12. Known server notes

- The `/api/cron/video-cleanup` route exists but no cron job is scheduled on the server yet. Don't add one unless asked.
- Old build backups in the live dir (`.next.bak-*`, `.next.pre-*`, `.next.prev*`) are kept on purpose and gitignored.
- `scripts/create-asha-accounts.ts` exists only on the server (it holds a hardcoded test password) and is excluded via `.git/info/exclude`. Never commit it.
