import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { auth, prisma } from "@/lib/auth";

function formatDate(d: Date) {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function toAlert(n: { id: string; source: string; title: string; body: string; createdAt: Date; read: boolean }) {
  return { id: n.id, from: n.source, title: n.title, text: n.body, date: formatDate(n.createdAt), read: n.read };
}

function inboxScope(request: Request, role?: string | null) {
  const requested = new URL(request.url).searchParams.get("audience");
  const audience = requested === "creator" || requested === "organizer" ? requested : role === "organizer" ? "organizer" : "creator";
  return { OR: [{ audience }, { audience: null }] };
}

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "You must be signed in." } }, { status: 401 });
  }

  // Older alerts without an audience are shared by both dashboards.
  const notifications = await prisma.notification.findMany({
    where: {
      userId: session.user.id,
      ...inboxScope(request, session.user.role),
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ data: notifications.map(toAlert) });
}

const bodySchema = z.object({ markAllRead: z.literal(true) });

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

  await prisma.notification.updateMany({ where: { userId: session.user.id, read: false, ...inboxScope(request, session.user.role) }, data: { read: true } });

  return NextResponse.json({ data: { ok: true } });
}
