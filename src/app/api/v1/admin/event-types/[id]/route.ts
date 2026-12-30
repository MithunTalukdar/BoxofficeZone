import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const patchSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  sortOrder: z.coerce.number().int().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("event-taxonomy", "edit");
  if (error) return error;
  const { id } = await params;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  const existing = await prisma.eventType.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Event type not found." } }, { status: 404 });
  }

  if (b.name !== undefined && b.name !== existing.name) {
    const dup = await prisma.eventType.findUnique({ where: { name: b.name } });
    if (dup) {
      return NextResponse.json({ error: { code: "CONFLICT", message: "An event type with this name already exists." } }, { status: 409 });
    }
  }

  await prisma.eventType.update({
    where: { id },
    data: {
      ...(b.name !== undefined ? { name: b.name } : {}),
      ...(b.sortOrder !== undefined ? { sortOrder: b.sortOrder } : {}),
    },
  });

  // Festivals store the type by name, so a rename must follow through — otherwise every festival that
  // picked it would be left holding a name nobody offers any more.
  if (b.name !== undefined && b.name !== existing.name) {
    await prisma.$executeRaw`UPDATE "festival" SET "eventTypes" = array_replace("eventTypes", ${existing.name}, ${b.name}) WHERE ${existing.name} = ANY("eventTypes")`;
  }

  return NextResponse.json({ data: { ok: true } });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("event-taxonomy", "delete");
  if (error) return error;
  const { id } = await params;

  const type = await prisma.eventType.findUnique({
    where: { id },
    select: { name: true, categories: { select: { name: true } }, genres: { select: { name: true } } },
  });
  if (!type) return NextResponse.json({ data: { ok: true } });

  await prisma.eventType.delete({ where: { id } });

  // A removed event type disappears from every festival that had chosen it — and so do the categories and
  // genres that only that type offered, so no festival keeps a pick the organizer can no longer see.
  await prisma.$executeRaw`UPDATE "festival" SET "eventTypes" = array_remove("eventTypes", ${type.name}) WHERE ${type.name} = ANY("eventTypes")`;
  const [stillCategories, stillGenres] = await Promise.all([
    prisma.eventCategoryOption.findMany({ select: { name: true } }),
    prisma.eventGenreOption.findMany({ select: { name: true } }),
  ]);
  const categoryStillOffered = new Set(stillCategories.map((c) => c.name));
  const genreStillOffered = new Set(stillGenres.map((g) => g.name));
  for (const { name } of type.categories) {
    if (categoryStillOffered.has(name)) continue;
    await prisma.$executeRaw`UPDATE "festival" SET "eventCategories" = array_remove("eventCategories", ${name}) WHERE ${name} = ANY("eventCategories")`;
  }
  for (const { name } of type.genres) {
    if (genreStillOffered.has(name)) continue;
    await prisma.$executeRaw`UPDATE "festival" SET "tags" = array_remove("tags", ${name}) WHERE ${name} = ANY("tags")`;
  }

  return NextResponse.json({ data: { ok: true } });
}
