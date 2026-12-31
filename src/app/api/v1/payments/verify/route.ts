import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyAndFulfillIntent } from "@/lib/server/gateway-intent-fulfiller";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

const bodySchema = z.object({
  intentId: z.string().trim().min(4).max(80),
  sessionId: z.string().trim().max(200).optional(),
  orderId: z.string().trim().max(120).optional(),
});

export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "BAD_REQUEST", message: "Invalid payment verification payload." } },
      { status: 400, headers: NO_STORE },
    );
  }
  const result = await verifyAndFulfillIntent(parsed.data.intentId, {
    sessionId: parsed.data.sessionId,
    orderId: parsed.data.orderId,
  });
  if (!result.ok) {
    return NextResponse.json(
      { error: { code: result.code, message: result.message } },
      { status: result.status, headers: NO_STORE },
    );
  }
  return NextResponse.json({ data: result.data }, { headers: NO_STORE });
}
