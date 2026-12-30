import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const translationsSchema = z.record(z.string(), z.object({ name: z.string().trim().max(120) }));

function cleanTranslations(translations: Record<string, { name: string }> | null | undefined) {
  if (!translations) return undefined;
  const entries = Object.entries(translations).filter(([, v]) => v.name.trim().length > 0);
  return entries.length > 0 ? Object.fromEntries(entries) : null;
}

const bodySchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  order: z.number().int().optional(),
  translations: translationsSchema.nullish(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("news", "edit");
  if (error) return error;

  const { id } = await params;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  await prisma.blogCategory.update({
    where: { id },
    data: {
      ...(b.name !== undefined ? { name: b.name } : {}),
      ...(b.order !== undefined ? { order: b.order } : {}),
      ...(b.translations !== undefined ? { translations: cleanTranslations(b.translations) ?? undefined } : {}),
    },
  });

  revalidatePath("/news");

  return NextResponse.json({ data: { ok: true } });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("news", "delete");
  if (error) return error;

  const { id } = await params;
  await prisma.blogCategory.delete({ where: { id } });

  revalidatePath("/news");

  return NextResponse.json({ data: { ok: true } });
}
