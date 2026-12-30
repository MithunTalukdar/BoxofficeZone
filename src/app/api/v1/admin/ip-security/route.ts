import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/admin-auth";
import { isEncryptionConfigured } from "@/lib/server/crypto-vault";
import {
  blockIpAddress,
  extractClientIp,
  listBlockedIps,
  normalizeIpKey,
  unblockIpAddress,
} from "@/lib/server/ip-security";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

export async function GET(req: Request) {
  const { error } = await requireSuperAdmin();
  if (error) return error;
  const items = await listBlockedIps();
  return NextResponse.json(
    {
      data: {
        currentIp: extractClientIp(req),
        encryptionConfigured: isEncryptionConfigured(),
        blockedIps: items,
      },
    },
    { headers: NO_STORE },
  );
}

const blockSchema = z.object({
  ip: z.string().trim().min(3).max(64),
  reason: z.string().trim().min(2).max(300),
  durationHours: z.number().finite().min(1).max(24 * 365).nullable().optional(),
});

export async function POST(req: Request) {
  const { session, error } = await requireSuperAdmin();
  if (error) return error;
  const parsed = blockSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: parsed.error.issues[0]?.message || "Invalid IP block payload." } }, { status: 400, headers: NO_STORE });
  }
  const callerIp = normalizeIpKey(extractClientIp(req));
  if (callerIp && callerIp === normalizeIpKey(parsed.data.ip)) {
    return NextResponse.json(
      { error: { code: "SELF_LOCKOUT", message: "Refusing to block your own active IP address." } },
      { status: 409, headers: NO_STORE },
    );
  }
  const entry = await blockIpAddress({
    ip: parsed.data.ip,
    reason: parsed.data.reason,
    blockedBy: session!.user.email || session!.user.id,
    durationHours: parsed.data.durationHours ?? null,
  });
  return NextResponse.json({ data: entry }, { status: 201, headers: NO_STORE });
}

export async function DELETE(req: Request) {
  const { error } = await requireSuperAdmin();
  if (error) return error;
  const ip = new URL(req.url).searchParams.get("ip") ?? "";
  if (!ip) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Missing ip parameter." } }, { status: 400, headers: NO_STORE });
  }
  await unblockIpAddress(ip);
  return NextResponse.json({ data: { unblocked: true, ip } }, { headers: NO_STORE });
}
