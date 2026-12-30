-- Superadmin (or role-granted) impersonation: track which admin session is
-- impersonating a session, and which admin roles are allowed to impersonate.
ALTER TABLE "session" ADD COLUMN "impersonatedBy" TEXT;
ALTER TABLE "admin_role" ADD COLUMN "canImpersonate" BOOLEAN NOT NULL DEFAULT false;
