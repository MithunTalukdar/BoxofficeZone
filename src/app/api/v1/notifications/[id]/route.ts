import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { auth, prisma } from "@/lib/auth";

async function requireOwnedNotification(id: string, userId: string) {
  const notification = await prisma.notification.findUnique({ where: { id } });
  if (!notification || notification.userId !== userId) {
    return { error: NextResponse.json({ error: { code: "NOT_FOUND", message: "Notification not found." } }, { status: 404 }) };
  }
  return { notification };
}

const bodySchema = z.object({ read: z.boolean().optional() });

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "You must be signed in." } }, { status: 401 });
  }

  const { id } = await params;
  const owned = await requireOwnedNotification(id, session.user.id);
  if (owned.error) return owned.error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const updated = await prisma.notification.update({
    where: { id },
    data: { read: parsed.data.read ?? true },
  });

  return NextResponse.json({ data: updated });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  if (!session?.user) {
    return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: "You must be signed in." } }, { status: 401 });
  }

  const { id } = await params;
  const owned = await requireOwnedNotification(id, session.user.id);
  if (owned.error) return owned.error;

  await prisma.notification.delete({ where: { id } });

  return NextResponse.json({ data: { id } });
}
