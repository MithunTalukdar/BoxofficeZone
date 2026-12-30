import crypto from "node:crypto";

const ALGO = "aes-256-gcm";

function resolveKey(): Buffer {
  const raw = process.env.BOZ_ENCRYPTION_KEY?.trim();
  if (!raw || raw.length < 32) {
    throw new Error("BOZ_ENCRYPTION_KEY (at least 32 chars) must be configured for AES-256-GCM encryption.");
  }
  return crypto.createHash("sha256").update(raw).digest();
}

/**
 * Authenticated AES-256-GCM field/payload encryption (`v1:ivHex:tagHex:cipherHex`).
 * Fails closed when `BOZ_ENCRYPTION_KEY` is missing or weak.
 */
export function encryptSecret(plaintext: string): string {
  const key = resolveKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptSecret(envelope: string): string {
  const parts = envelope.split(":");
  if (parts.length !== 4 || parts[0] !== "v1") {
    throw new Error("Unsupported encrypted payload format.");
  }
  const key = resolveKey();
  const iv = Buffer.from(parts[1], "hex");
  const tag = Buffer.from(parts[2], "hex");
  const data = Buffer.from(parts[3], "hex");
  const decipher = crypto.createDecipheriv(ALGO, key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

export function isEncryptionConfigured(): boolean {
  const raw = process.env.BOZ_ENCRYPTION_KEY?.trim();
  return Boolean(raw && raw.length >= 32);
}
