import { ACTING_CONTEXT_COOKIE } from "@/lib/acting-context";
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { auth, prisma } from "@/lib/auth";

const bodySchema = z.object({
  role: z.enum(["creator", "organizer"]),
});

export async function PATCH(request: Request) {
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
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const { role } = parsed.data;

  const before = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { hasOrganizerAccount: true, email: true, name: true },
  });
  const firstOrganizerSwitch = role === "organizer" && !before?.hasOrganizerAccount;

  const user = await prisma.user.update({
    where: { id: session.user.id },
    data: {
      role,
      // Every account starts as a creator; switching into organizer mode
      // for the first time unlocks the organizer profile permanently.
      ...(role === "organizer" ? { hasOrganizerAccount: true } : {}),
    },
    select: {
      id: true,
      role: true,
      hasOrganizerAccount: true,
    },
  });

  if (role === "organizer") {
    const { checkAndGrantForUser } = await import("@/lib/server/auto-membership");
    await checkAndGrantForUser(user.id).catch((err) => console.error("Failed to check auto-membership on role switch:", err));
  }

  if (firstOrganizerSwitch && before?.email) {
    const { sendWelcomeEmail } = await import("@/lib/server/account-emails");
    await sendWelcomeEmail({ email: before.email, name: before.name, kind: "organizer" }).catch((err) =>
      console.error("Failed to send organizer welcome email:", err),
    );
  }

  // The role was written via Prisma directly, bypassing Better Auth's own
  // update path, so its session cookie cache still holds the pre-switch
  // role. Force a fresh session fetch so the cache gets re-signed with the
  // new role before the client reloads.
  const refreshed = await auth.api.getSession({
    headers: request.headers,
    query: { disableCookieCache: true },
    asResponse: true,
  });

  const response = NextResponse.json({ data: user });
  refreshed.headers.forEach((value, key) => {
    if (key.toLowerCase() === "set-cookie") response.headers.append(key, value);
  });
  response.cookies.delete(ACTING_CONTEXT_COOKIE);
  return response;
}
