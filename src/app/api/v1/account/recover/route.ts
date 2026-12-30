import { NextResponse } from "next/server";
import { z } from "zod";
import { recoverAccount } from "@/lib/server/account-deletion";

const bodySchema = z.object({ token: z.string().min(1) });

// Public on purpose: the person recovering is signed out (their sessions were ended when the
// deletion was scheduled). The 256-bit emailed token is the proof of ownership.
export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "This recovery link is incomplete." } }, { status: 400 });
  }

  const ok = await recoverAccount(parsed.data.token);
  if (!ok) {
    return NextResponse.json(
      { error: { code: "INVALID_OR_EXPIRED", message: "This recovery link is invalid, already used, or the 7 days are over." } },
      { status: 410 },
    );
  }
  return NextResponse.json({ data: { ok: true } });
}
