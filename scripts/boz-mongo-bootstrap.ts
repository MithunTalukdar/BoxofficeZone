// Idempotent MongoDB Atlas / Replica Set bootstrap script.
// Connects via MONGODB_URI + MONGODB_DB_NAME (never prints secrets), creates all
// core/unique/payment-replay/catalog indexes, and prints health & count summary.
// Usage: npx tsx scripts/boz-mongo-bootstrap.ts
import "dotenv/config";
import { closeMongoClient, ensureCoreMongoIndexes, getMongoDb, readMongoEnvConfig } from "../src/lib/mongodb";

async function main() {
  const cfg = readMongoEnvConfig();
  if (!cfg) {
    throw new Error("Set MONGODB_URI and MONGODB_DB_NAME in your environment before running bootstrap.");
  }
  const db = await getMongoDb();
  const indexes = await ensureCoreMongoIndexes(db);
  const collections = await db.listCollections({}, { nameOnly: true }).toArray();
  const userCount = await db.collection("user").countDocuments();
  const festCount = await db.collection("festival").countDocuments();
  console.log(
    JSON.stringify(
      {
        ok: true,
        dbName: cfg.dbName,
        collections: collections.length,
        createdIndexes: indexes.created.length,
        skippedIndexes: indexes.skipped.length,
        users: userCount,
        festivals: festCount,
      },
      null,
      2,
    ),
  );
}

main()
  .catch((err) => {
    console.error("MongoDB bootstrap failed:", err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeMongoClient().catch(() => {});
  });
