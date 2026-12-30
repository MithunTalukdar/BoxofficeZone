import { prisma } from "@/lib/auth";

const FOREVER_EXPIRY = new Date("2099-12-31T23:59:59.000Z");
const nsIdentifier = (ns: string) => `boz-kv:${ns}`;
const rowId = (ns: string, key: string) => `boz-kv:${ns}:${key}`;

/**
 * Namespace-scoped persistent JSON store backed by the existing `Verification`
 * table (`id`, `identifier`, `value`, `expiresAt`). Works identically on both
 * PostgreSQL and MongoDB (`BOZ_DB_DRIVER=mongodb`) with zero schema migrations.
 * Better Auth never sweeps future-dated rows and every existing `deleteMany`
 * targets its own explicit identifier prefix.
 */
export async function kvGet<T>(ns: string, key: string): Promise<T | null> {
  const row = await prisma.verification.findUnique({ where: { id: rowId(ns, key) } });
  if (!row || row.expiresAt.getTime() <= Date.now()) return null;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return null;
  }
}

export async function kvSet<T>(ns: string, key: string, value: T, ttlMs?: number): Promise<void> {
  const id = rowId(ns, key);
  const identifier = nsIdentifier(ns);
  const serialized = JSON.stringify(value);
  const expiresAt = ttlMs ? new Date(Date.now() + ttlMs) : FOREVER_EXPIRY;
  await prisma.verification.upsert({
    where: { id },
    create: { id, identifier, value: serialized, expiresAt },
    update: { identifier, value: serialized, expiresAt },
  });
}

export async function kvDelete(ns: string, key: string): Promise<boolean> {
  const res = await prisma.verification.deleteMany({ where: { id: rowId(ns, key) } });
  return res.count > 0;
}

export async function kvList<T>(ns: string, limit = 500): Promise<Array<{ key: string; value: T; createdAt: Date }>> {
  const prefix = `${nsIdentifier(ns)}:`;
  const rows = await prisma.verification.findMany({
    where: { identifier: nsIdentifier(ns), expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  const out: Array<{ key: string; value: T; createdAt: Date }> = [];
  for (const r of rows) {
    try {
      out.push({
        key: r.id.startsWith(prefix) ? r.id.slice(prefix.length) : r.id,
        value: JSON.parse(r.value) as T,
        createdAt: r.createdAt ?? new Date(),
      });
    } catch {
      // Skip malformed entry safely rather than breaking listing endpoints.
    }
  }
  return out;
}
