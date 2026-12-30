import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const bodySchema = z.object({
  eventTypeId: z.string().trim().min(1),
  name: z.string().trim().min(1).max(120),
});

export async function POST(req: Request) {
  const { error } = await requireChannelPermission("event-taxonomy", "edit");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  const eventType = await prisma.eventType.findUnique({ where: { id: b.eventTypeId } });
  if (!eventType) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Event type not found." } }, { status: 404 });
  }

  const maxOrder = await prisma.eventCategoryOption.aggregate({
    where: { eventTypeId: b.eventTypeId },
    _max: { sortOrder: true },
  });

  const created = await prisma.eventCategoryOption.create({
    data: {
      eventTypeId: b.eventTypeId,
      name: b.name,
      sortOrder: (maxOrder._max.sortOrder ?? -1) + 1,
    },
  });

  return NextResponse.json({ data: created });
}
