import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/admin-auth";
import { DISPLAY_CURRENCIES } from "@/lib/display-currency";
import { kvGet, kvSet } from "@/lib/server/boz-store";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

const entrySchema = z.object({
  proMonthly: z.number().finite().min(0).max(1_000_000).optional(),
  proAnnual: z.number().finite().min(0).max(10_000_000).optional(),
  premiumMonthly: z.number().finite().min(0).max(1_000_000).optional(),
  premiumAnnual: z.number().finite().min(0).max(10_000_000).optional(),
  screeningAddon: z.number().finite().min(0).max(1_000_000).optional(),
  invitePack30: z.number().finite().min(0).max(1_000_000).optional(),
});

const tableSchema = z.record(z.string(), entrySchema);
export type MultiCurrencyOverrideTable = z.infer<typeof tableSchema>;

export async function GET() {
  const { error } = await requireSuperAdmin();
  if (error) return error;
  const saved = (await kvGet<MultiCurrencyOverrideTable>("pricing", "multi-currency-overrides")) ?? {};
  return NextResponse.json(
    {
      data: {
        supportedCurrencies: DISPLAY_CURRENCIES.map((c) => c.code),
        overrides: saved,
      },
    },
    { headers: NO_STORE },
  );
}

export async function PUT(req: Request) {
  const { error } = await requireSuperAdmin();
  if (error) return error;
  const parsed = tableSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid currency price table." } }, { status: 400, headers: NO_STORE });
  }
  const allowed = new Set(DISPLAY_CURRENCIES.map((c) => c.code));
  const cleaned: MultiCurrencyOverrideTable = {};
  for (const [code, vals] of Object.entries(parsed.data)) {
    const upper = code.trim().toUpperCase();
    if (!allowed.has(upper)) continue;
    cleaned[upper] = vals;
  }
  await kvSet("pricing", "multi-currency-overrides", cleaned);
  return NextResponse.json({ data: cleaned }, { headers: NO_STORE });
}
