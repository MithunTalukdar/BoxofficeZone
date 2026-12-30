import { MongoClient, type ClientSession, type Db } from "mongodb";
import { MongoAppError, type BozDoc } from "./decimal";

export interface MongoEnvConfig {
  uri: string;
  dbName: string;
}

export function readMongoEnvConfig(env: NodeJS.ProcessEnv = process.env): MongoEnvConfig | null {
  const uri = env.MONGODB_URI?.trim() || env.BOZ_MONGODB_URI?.trim();
  const dbName = env.MONGODB_DB_NAME?.trim();
  if (!uri || !dbName) return null;
  if (!/^mongodb(\+srv)?:\/\//.test(uri)) {
    throw new MongoAppError(500, "INVALID_MONGODB_URI", "MONGODB_URI must start with mongodb:// or mongodb+srv://.");
  }
  if (!/^[a-zA-Z0-9_-]{1,63}$/.test(dbName)) {
    throw new MongoAppError(500, "INVALID_MONGODB_DB_NAME", "MONGODB_DB_NAME contains invalid characters.");
  }
  return { uri, dbName };
}

export function isMongoDriverEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.BOZ_DB_DRIVER?.trim().toLowerCase() === "mongodb";
}

const g = globalThis as typeof globalThis & {
  __bozMongoClient?: MongoClient;
  __bozMongoConnectPromise?: Promise<MongoClient>;
  __bozMongoUri?: string;
  __bozMongoIndexesPromise?: Promise<void>;
};

export async function getMongoClient(): Promise<MongoClient> {
  const cfg = readMongoEnvConfig();
  if (!cfg) {
    throw new MongoAppError(503, "MONGODB_NOT_CONFIGURED", "MONGODB_URI and MONGODB_DB_NAME must be configured.");
  }
  if (g.__bozMongoClient && g.__bozMongoUri === cfg.uri) {
    return g.__bozMongoClient;
  }
  if (!g.__bozMongoConnectPromise || g.__bozMongoUri !== cfg.uri) {
    const isLocal = /^mongodb:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(cfg.uri);
    const client = new MongoClient(cfg.uri, {
      ...(isLocal ? {} : { tls: true }),
      retryWrites: true,
      writeConcern: { w: "majority" },
      serverSelectionTimeoutMS: 15_000,
    });
    g.__bozMongoUri = cfg.uri;
    g.__bozMongoConnectPromise = client.connect().then((connected) => {
      g.__bozMongoClient = connected;
      return connected;
    });
  }
  return g.__bozMongoConnectPromise;
}

export async function getMongoDb(): Promise<Db> {
  const cfg = readMongoEnvConfig();
  if (!cfg) {
    throw new MongoAppError(503, "MONGODB_NOT_CONFIGURED", "MONGODB_URI and MONGODB_DB_NAME must be configured.");
  }
  const client = await getMongoClient();
  const db = client.db(cfg.dbName);
  if (isMongoDriverEnabled() && !g.__bozMongoIndexesPromise) {
    const { ensureCoreMongoIndexes } = await import("./indexes");
    g.__bozMongoIndexesPromise = ensureCoreMongoIndexes(db)
      .then(() => undefined)
      .catch((err) => {
        g.__bozMongoIndexesPromise = undefined;
        throw err;
      });
  }
  if (g.__bozMongoIndexesPromise) await g.__bozMongoIndexesPromise;
  return db;
}

export async function closeMongoClient(): Promise<void> {
  const client = g.__bozMongoClient;
  g.__bozMongoClient = undefined;
  g.__bozMongoConnectPromise = undefined;
  g.__bozMongoUri = undefined;
  g.__bozMongoIndexesPromise = undefined;
  if (client) await client.close();
}

function hasErrorLabel(err: unknown, label: string): boolean {
  if (typeof err !== "object" || err === null) return false;
  const candidate = err as { hasErrorLabel?: (name: string) => boolean; errorLabels?: string[] };
  if (typeof candidate.hasErrorLabel === "function" && candidate.hasErrorLabel(label)) return true;
  return Array.isArray(candidate.errorLabels) && candidate.errorLabels.includes(label);
}

// Replica-set ACID transaction wrapper with automatic retries on transient
// write conflicts (MongoDB equivalent of PostgreSQL serialization retries).
export async function withMongoTx<T>(
  client: MongoClient,
  fn: (session: ClientSession) => Promise<T>,
  options: { maxAttempts?: number } = {},
): Promise<T> {
  const maxAttempts = options.maxAttempts ?? 8;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const session = client.startSession();
    try {
      let result!: T;
      await session.withTransaction(
        async () => {
          result = await fn(session);
        },
        {
          readConcern: { level: "snapshot" },
          writeConcern: { w: "majority" },
          readPreference: "primary",
        },
      );
      return result;
    } catch (err) {
      if (err instanceof MongoAppError) throw err;
      const code = typeof err === "object" && err !== null ? (err as { code?: number }).code : undefined;
      const retryable =
        code === 112 ||
        hasErrorLabel(err, "TransientTransactionError") ||
        hasErrorLabel(err, "UnknownTransactionCommitResult");
      if (retryable && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, Math.min(200, 15 * attempt)));
        continue;
      }
      throw err;
    } finally {
      await session.endSession();
    }
  }
  throw new MongoAppError(409, "WRITE_CONFLICT", "Too many concurrent updates; please retry.");
}

// Equivalent of PostgreSQL `SELECT id FROM "user" WHERE id = $1 FOR UPDATE`.
// Bumping `_bozLockVersion` inside the transaction forces WiredTiger to
// serialize concurrent transactions touching the same user document.
export async function lockUserInTx(db: Db, session: ClientSession, userId: string): Promise<BozDoc> {
  const user = await db.collection<BozDoc>("user").findOneAndUpdate(
    { _id: userId },
    { $inc: { _bozLockVersion: 1 } },
    { session, returnDocument: "after" },
  );
  if (!user) throw new MongoAppError(404, "NOT_FOUND", "User not found.");
  return user;
}
