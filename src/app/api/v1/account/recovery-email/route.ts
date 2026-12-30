import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { auth, prisma } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { recoveryEmailChangedNotice } from "@/lib/email-templates";

const bodySchema = z.object({
  password: z.string().min(1, "Enter your password."),
  // Trimmed and lower-cased first, so a pasted trailing space or capital letter can't fail the check.
  recoveryEmail: z.string().trim().toLowerCase().pipe(z.string().email("Enter a valid email address, like name@example.com.")),
});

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
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message ?? "Please check the password and email and try again.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const { password, recoveryEmail } = parsed.data;

  // No separate verification step for the recovery email itself — the
  // account password is the gate, per product requirement.
  if (recoveryEmail === session.user.email.trim().toLowerCase()) {
    return NextResponse.json({ error: { code: "SAME_EMAIL", message: "Use a different recovery address." } }, { status: 400 });
  }

  const verified = await auth.api
    .verifyPassword({ headers: await headers(), body: { password } })
    .catch(() => null);
  if (!verified?.status) {
    return NextResponse.json(
      { error: { code: "INVALID_PASSWORD", message: "Incorrect password." } },
      { status: 400 },
    );
  }

  const user = await prisma.user.update({
    where: { id: session.user.id },
    data: { recoveryEmail },
    select: { id: true, recoveryEmail: true },
  });

  await sendEmail({
    to: session.user.email,
    subject: "Your recovery email was updated",
    html: recoveryEmailChangedNotice(recoveryEmail),
  }).catch(() => {});

  // Recovery email is written via Prisma directly, bypassing Better Auth's
  // own update path, so the session cookie cache still holds the stale
  // value — force a fresh sign so the client sees the new value immediately.
  const refreshed = await auth.api.getSession({
    headers: request.headers,
    query: { disableCookieCache: true },
    asResponse: true,
  });

  const response = NextResponse.json({ data: user });
  refreshed.headers.forEach((value, key) => {
    if (key.toLowerCase() === "set-cookie") response.headers.append(key, value);
  });
  return response;
}
