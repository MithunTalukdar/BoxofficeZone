import { NextResponse } from "next/server";
import { z } from "zod";
import { kvGet, kvSet } from "@/lib/server/boz-store";
import type { AffiliateRecord } from "@/app/api/v1/admin/affiliates/route";

export const dynamic = "force-dynamic";
const bodySchema = z.object({ code: z.string().trim().min(3).max(32) });

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid referral code." } }, { status: 400 });
  }
  const code = parsed.data.code.toUpperCase();
  const existing = await kvGet<AffiliateRecord>("affiliate", code);
  if (!existing || !existing.active) {
    return NextResponse.json({ data: { tracked: false } });
  }
  await kvSet("affiliate", code, { ...existing, clicks: existing.clicks + 1 });
  return NextResponse.json({ data: { tracked: true, code } });
}
