import { NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/admin-auth";
import {
  getMongoDb,
  getSuperAdminOverview,
  isMongoDriverEnabled,
  readMongoEnvConfig,
  reconcileSuperAdminLedger,
} from "@/lib/mongodb";

const NO_STORE = { "Cache-Control": "private, no-store" };

// Super Admin read-only health and ledger reconciliation view for the MongoDB
// cutover target. Safe when PostgreSQL is still the live driver (returns
// configured: false without opening any network connection or printing URIs).
export async function GET() {
  const { error } = await requireSuperAdmin();
  if (error) return error;

  const cfg = readMongoEnvConfig();
  const activeDriver = isMongoDriverEnabled() ? "mongodb" : "postgresql";
  if (!cfg) {
    return NextResponse.json(
      { data: { activeDriver, configured: false, overview: null, reconciliation: null } },
      { headers: NO_STORE },
    );
  }

  try {
    const db = await getMongoDb();
    const [overview, reconciliation] = await Promise.all([
      getSuperAdminOverview(db),
      reconcileSuperAdminLedger(db),
    ]);
    return NextResponse.json(
      { data: { activeDriver, configured: true, dbName: cfg.dbName, overview, reconciliation } },
      { headers: NO_STORE },
    );
  } catch {
    return NextResponse.json(
      { error: { code: "MONGODB_UNAVAILABLE", message: "Could not read MongoDB health or reconciliation data." } },
      { status: 503, headers: NO_STORE },
    );
  }
}
