-- Postgres does not auto-index foreign key columns, and these four tables
-- are queried by userId on every login / "switch account" request but had
-- no index on it, forcing a sequential scan.
CREATE INDEX IF NOT EXISTS "session_userId_idx" ON "session"("userId");
CREATE INDEX IF NOT EXISTS "account_userId_idx" ON "account"("userId");
CREATE INDEX IF NOT EXISTS "organizer_team_member_userId_idx" ON "organizer_team_member"("userId");
CREATE INDEX IF NOT EXISTS "judge_userId_idx" ON "judge"("userId");
