import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireChannelPermission } from "@/lib/admin-auth";
import { kvDelete, kvGet, kvList, kvSet } from "@/lib/server/boz-store";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

export type AffiliateRecord = {
  id: string;
  code: string;
  partnerName: string;
  partnerEmail: string;
  commissionPct: number;
  clicks: number;
  conversions: number;
  earnedUsd: number;
  active: boolean;
  createdAt: string;
};

export async function GET() {
  const { error } = await requireChannelPermission("marketing-requests", "view");
  if (error) return error;
  const rows = await kvList<AffiliateRecord>("affiliate", 500);
  return NextResponse.json({ data: rows.map((r) => r.value) }, { headers: NO_STORE });
}

const createSchema = z.object({
  code: z.string().trim().min(3).max(32).transform((v) => v.toUpperCase().replace(/[^A-Z0-9_-]/g, "")),
  partnerName: z.string().trim().min(2).max(120),
  partnerEmail: z.string().trim().email().max(180),
  commissionPct: z.number().finite().min(0).max(50).default(10),
});

export async function POST(req: Request) {
  const { error } = await requireChannelPermission("marketing-requests", "edit");
  if (error) return error;
  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || parsed.data.code.length < 3) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid affiliate details." } }, { status: 400, headers: NO_STORE });
  }
  const existing = await kvGet<AffiliateRecord>("affiliate", parsed.data.code);
  if (existing) {
    return NextResponse.json({ error: { code: "DUPLICATE", message: "Affiliate code already exists." } }, { status: 409, headers: NO_STORE });
  }
  const rec: AffiliateRecord = {
    id: crypto.randomUUID(),
    code: parsed.data.code,
    partnerName: parsed.data.partnerName,
    partnerEmail: parsed.data.partnerEmail.toLowerCase(),
    commissionPct: parsed.data.commissionPct,
    clicks: 0,
    conversions: 0,
    earnedUsd: 0,
    active: true,
    createdAt: new Date().toISOString(),
  };
  await kvSet("affiliate", rec.code, rec);
  return NextResponse.json({ data: rec }, { status: 201, headers: NO_STORE });
}

const patchSchema = z.object({
  code: z.string().trim().min(3).max(32),
  active: z.boolean().optional(),
  commissionPct: z.number().finite().min(0).max(50).optional(),
  addConversionUsd: z.number().finite().min(0).max(100_000).optional(),
});

export async function PATCH(req: Request) {
  const { error } = await requireChannelPermission("marketing-requests", "edit");
  if (error) return error;
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid update payload." } }, { status: 400, headers: NO_STORE });
  }
  const code = parsed.data.code.toUpperCase();
  const existing = await kvGet<AffiliateRecord>("affiliate", code);
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Affiliate code not found." } }, { status: 404, headers: NO_STORE });
  }
  const pct = parsed.data.commissionPct ?? existing.commissionPct;
  const extraEarned = parsed.data.addConversionUsd ? Math.round(((parsed.data.addConversionUsd * pct) / 100) * 100) / 100 : 0;
  const updated: AffiliateRecord = {
    ...existing,
    active: parsed.data.active ?? existing.active,
    commissionPct: pct,
    conversions: existing.conversions + (parsed.data.addConversionUsd ? 1 : 0),
    earnedUsd: Math.round((existing.earnedUsd + extraEarned) * 100) / 100,
  };
  await kvSet("affiliate", code, updated);
  return NextResponse.json({ data: updated }, { headers: NO_STORE });
}

export async function DELETE(req: Request) {
  const { error } = await requireChannelPermission("marketing-requests", "delete");
  if (error) return error;
  const code = (new URL(req.url).searchParams.get("code") ?? "").toUpperCase();
  if (!code) return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Missing code." } }, { status: 400, headers: NO_STORE });
  await kvDelete("affiliate", code);
  return NextResponse.json({ data: { deleted: true } }, { headers: NO_STORE });
}
