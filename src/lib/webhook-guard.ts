import dns from "node:dns/promises";
import net from "node:net";

export const MAX_WEBHOOKS_PER_ACCOUNT = 20;
export const WEBHOOK_CREATE_COOLDOWN_MS = 5_000;

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some(n => Number.isNaN(n))) return true;
  const [a, b] = parts;
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

function isPrivateIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === "::1") return true;
  if (normalized.startsWith("fe80:")) return true;
  if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true;
  if (normalized.startsWith("::ffff:")) return isPrivateIPv4(normalized.slice(7));
  return false;
}

function isBlockedAddress(ip: string): boolean {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateIPv4(ip);
  if (version === 6) return isPrivateIPv6(ip);
  return true;
}

const BLOCKED_HOSTNAMES = new Set(["localhost", "metadata.google.internal"]);

export async function validateWebhookUrl(rawUrl: string): Promise<{ ok: true } | { ok: false; message: string }> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return { ok: false, message: "Webhook URL is not valid." };
  }

  if (url.protocol !== "https:") {
    return { ok: false, message: "Webhook URL must use https://." };
  }

  const hostname = url.hostname.toLowerCase();
  if (BLOCKED_HOSTNAMES.has(hostname) || hostname.endsWith(".local") || hostname.endsWith(".internal")) {
    return { ok: false, message: "Webhook URL points to a disallowed host." };
  }

  if (net.isIP(hostname)) {
    if (isBlockedAddress(hostname)) {
      return { ok: false, message: "Webhook URL points to a disallowed host." };
    }
    return { ok: true };
  }

  try {
    const records = await dns.lookup(hostname, { all: true });
    if (records.length === 0 || records.some(r => isBlockedAddress(r.address))) {
      return { ok: false, message: "Webhook URL points to a disallowed host." };
    }
  } catch {
    return { ok: false, message: "Webhook URL host could not be resolved." };
  }

  return { ok: true };
}
