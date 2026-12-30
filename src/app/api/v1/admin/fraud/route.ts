import { NextResponse } from "next/server";
import { z } from "zod";
import { requireChannelPermission } from "@/lib/admin-auth";
import { runFraudScan, setFraudDecision } from "@/lib/server/fraud-detection";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

export async function GET() {
  const { error } = await requireChannelPermission("activity-logs", "view");
  if (error) return error;
  const signals = await runFraudScan();
  return NextResponse.json({ data: signals }, { headers: NO_STORE });
}

const patchSchema = z.object({
  id: z.string().trim().min(3).max(160),
  status: z.enum(["open", "cleared", "flagged"]),
});

export async function PATCH(req: Request) {
  const { error } = await requireChannelPermission("activity-logs", "edit");
  if (error) return error;
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid fraud decision." } }, { status: 400, headers: NO_STORE });
  }
  const updated = await setFraudDecision(parsed.data.id, parsed.data.status);
  return NextResponse.json({ data: updated }, { headers: NO_STORE });
}
