import { randomUUID } from "crypto";
import { mkdir, readFile, unlink, stat, writeFile } from "fs/promises";
import path from "path";

// Default storage backend for festival backup zips: local server disk under
// <project-root>/var/festival-backups/ (gitignored). This app runs on a
// persistent host, not a serverless/ephemeral filesystem, so writes here
// survive between requests. Swap only the bodies of these functions to move
// to a real object store (S3, Vercel Blob, ...) later — callers only ever
// deal with an opaque `filename` key, same convention as src/lib/storage.ts.
const BACKUP_DIR = path.join(process.cwd(), "var", "festival-backups");

function safeFilePath(filename: string) {
  // filename is always one we generated (see generateBackupFilename) — this
  // guard just keeps path traversal impossible even if that ever changes.
  const base = path.basename(filename);
  return path.join(BACKUP_DIR, base);
}

export function generateBackupFilename(festivalId: string) {
  return `${festivalId}-${Date.now()}-${randomUUID().slice(0, 8)}.zip`;
}

export async function saveBackupZip(filename: string, buffer: Buffer): Promise<{ sizeBytes: number }> {
  await mkdir(BACKUP_DIR, { recursive: true });
  const filePath = safeFilePath(filename);
  await writeFile(filePath, buffer);
  const stats = await stat(filePath);
  return { sizeBytes: stats.size };
}

export async function readBackupZip(filename: string): Promise<Buffer> {
  return readFile(safeFilePath(filename));
}

export async function deleteBackupZip(filename: string): Promise<void> {
  await unlink(safeFilePath(filename)).catch(() => {});
}
