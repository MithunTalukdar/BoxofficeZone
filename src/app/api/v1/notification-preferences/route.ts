import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { auth, prisma } from "@/lib/auth";

const AUDIENCES = ["creator", "organizer"] as const;

function parseAudience(value: string | null) {
  return (AUDIENCES as readonly string[]).includes(value ?? "") ? (value as (typeof AUDIENCES)[number]) : null;
}

function toPayload(
  pref: { disabledCategories: unknown; notifyEmail: string | null; digestFrequency: string | null } | null,
  accountEmail: string,
) {
  return {
    disabledCategories: Array.isArray(pref?.disabledCategories)
      ? pref!.disabledCategories.filter((v): v is string => typeof v === "string")
      : [],
    // The address notifications actually go to. Defaults to the login email
    // until the user overrides it; a cleared override falls back here too.
    notifyEmail: pref?.notifyEmail || accountEmail,
    accountEmail,
    digestFrequency: pref?.digestFrequency ?? "instant",
  };
}

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "You must be signed in." } }, { status: 401 });
  }

  const audience = parseAudience(new URL(request.url).searchParams.get("audience"));
  if (!audience) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "audience must be creator or organizer." } }, { status: 400 });
  }

  const pref = await prisma.notificationPreference.findUnique({
    where: { userId_audience: { userId: session.user.id, audience } },
  });

  return NextResponse.json({ data: toPayload(pref, session.user.email) });
}

const bodySchema = z.object({
  audience: z.enum(AUDIENCES),
  disabledCategories: z.array(z.string().min(1).max(64)).max(200),
  notifyEmail: z.union([z.string().email(), z.literal("")]).optional(),
  digestFrequency: z.enum(["instant", "daily", "weekly"]).optional(),
});

export async function PATCH(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "You must be signed in." } }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const { audience, disabledCategories } = parsed.data;
  const accountEmail = session.user.email;
  const trimmedEmail = (parsed.data.notifyEmail ?? "").trim();
  // Only persist an override when it actually differs from the login email, so
  // a later change to the account email keeps flowing through by default.
  const notifyEmail =
    trimmedEmail && trimmedEmail.toLowerCase() !== accountEmail.toLowerCase() ? trimmedEmail : null;
  const digestFrequency = parsed.data.digestFrequency ?? null;

  const pref = await prisma.notificationPreference.upsert({
    where: { userId_audience: { userId: session.user.id, audience } },
    create: { userId: session.user.id, audience, disabledCategories, notifyEmail, digestFrequency },
    update: { disabledCategories, notifyEmail, digestFrequency },
  });

  return NextResponse.json({ data: toPayload(pref, accountEmail) });
}
