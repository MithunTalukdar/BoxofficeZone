import { kvDelete, kvGet, kvList, kvSet } from "@/lib/server/boz-store";

export type BlockedIpEntry = {
  ip: string;
  reason: string;
  blockedBy: string;
  blockedAt: string;
  expiresAt: string | null;
};

export function extractClientIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export function normalizeIpKey(ip: string): string {
  return ip.trim().toLowerCase().replace(/[^a-f0-9.:]/g, "");
}

export async function isIpBlocked(ip: string): Promise<boolean> {
  const key = normalizeIpKey(ip);
  if (!key || key === "unknown") return false;
  const entry = await kvGet<BlockedIpEntry>("ip-block", key);
  if (!entry) return false;
  if (entry.expiresAt && new Date(entry.expiresAt).getTime() <= Date.now()) {
    await kvDelete("ip-block", key);
    return false;
  }
  return true;
}

export async function listBlockedIps(): Promise<BlockedIpEntry[]> {
  const rows = await kvList<BlockedIpEntry>("ip-block", 500);
  const now = Date.now();
  return rows
    .map((r) => r.value)
    .filter((e) => !e.expiresAt || new Date(e.expiresAt).getTime() > now)
    .sort((a, b) => b.blockedAt.localeCompare(a.blockedAt));
}

export async function blockIpAddress(input: {
  ip: string;
  reason: string;
  blockedBy: string;
  durationHours?: number | null;
}): Promise<BlockedIpEntry> {
  const ip = normalizeIpKey(input.ip);
  if (!ip) throw new Error("Invalid IP address.");
  const expiresAt =
    input.durationHours && input.durationHours > 0
      ? new Date(Date.now() + input.durationHours * 3600_000).toISOString()
      : null;
  const ttlMs = input.durationHours && input.durationHours > 0 ? input.durationHours * 3600_000 : undefined;
  const entry: BlockedIpEntry = {
    ip,
    reason: input.reason.trim().slice(0, 300),
    blockedBy: input.blockedBy,
    blockedAt: new Date().toISOString(),
    expiresAt,
  };
  await kvSet("ip-block", ip, entry, ttlMs);
  return entry;
}

export async function unblockIpAddress(ip: string): Promise<boolean> {
  return kvDelete("ip-block", normalizeIpKey(ip));
}
