/**
 * True when the active database backend is configured:
 * - MongoDB mode (`BOZ_DB_DRIVER=mongodb` + `MONGODB_URI`)
 * - PostgreSQL mode (`DATABASE_URL`)
 *
 * Replaces raw `process.env.DATABASE_URL` checks so MongoDB-only deployments
 * (such as Hostinger VPS + MongoDB Atlas with no PostgreSQL server) never
 * short-circuit pages, APIs, or cron jobs into empty preview mode.
 */
export function hasConfiguredDatabase(): boolean {
  const driver = process.env.BOZ_DB_DRIVER?.trim().toLowerCase();
  if (driver === "mongodb") {
    return Boolean(process.env.MONGODB_URI?.trim());
  }
  return Boolean(process.env.DATABASE_URL?.trim());
}
