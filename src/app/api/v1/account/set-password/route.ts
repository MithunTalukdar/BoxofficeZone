import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/lib/auth";

const bodySchema = z.object({
  newPassword: z.string().min(8),
});

// For accounts created via social sign-in (e.g. Google) that have no
// credential password yet. Better Auth's setPassword is server-only and
// rejects users who already have a password.
export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user) {
    return NextResponse.json(
      { error: { code: "UNAUTHENTICATED", message: "You must be signed in." } },
      { status: 401 },
    );
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Password must be at least 8 characters." } },
      { status: 400 },
    );
  }

  try {
    await auth.api.setPassword({
      headers: await headers(),
      body: { newPassword: parsed.data.newPassword },
    });
  } catch (err) {
    const raw = err instanceof Error ? err.message : "";
    const message = /already has a password/i.test(raw)
      ? "This account already has a password set."
      : /password.*(short|long|invalid|weak)/i.test(raw)
        ? "Password does not meet requirements."
        : "Failed to set password.";
    return NextResponse.json({ error: { code: "SET_PASSWORD_FAILED", message } }, { status: 400 });
  }
  return NextResponse.json({ data: { ok: true } });
}
