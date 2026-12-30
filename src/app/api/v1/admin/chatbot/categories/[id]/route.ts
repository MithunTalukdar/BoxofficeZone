import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const patchSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1)
    .max(60)
    .regex(/^[a-z0-9-]+$/, "Key must be lowercase letters, numbers, and hyphens only.")
    .optional(),
  label: z.string().trim().min(1).max(80).optional(),
  icon: z.string().trim().min(1).max(40).optional(),
  isActive: z.boolean().optional(),
  isSupportLink: z.boolean().optional(),
  introText: z.string().trim().max(2000).optional().nullable(),
  ctaLabel: z.string().trim().max(80).optional().nullable(),
  ctaUrl: z.string().trim().max(300).optional().nullable(),
  supportEmail: z.string().trim().max(200).optional().nullable(),
  supportHours: z.string().trim().max(200).optional().nullable(),
  order: z.coerce.number().int().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("chatbot", "edit");
  if (error) return error;
  const { id } = await params;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  const existing = await prisma.chatbotCategory.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Category not found." } }, { status: 404 });
  }

  if (b.key !== undefined && b.key !== existing.key) {
    const dup = await prisma.chatbotCategory.findUnique({ where: { key: b.key } });
    if (dup) {
      return NextResponse.json({ error: { code: "CONFLICT", message: "A category with this key already exists." } }, { status: 409 });
    }
  }

  await prisma.chatbotCategory.update({
    where: { id },
    data: {
      ...(b.key !== undefined ? { key: b.key } : {}),
      ...(b.label !== undefined ? { label: b.label } : {}),
      ...(b.icon !== undefined ? { icon: b.icon } : {}),
      ...(b.isActive !== undefined ? { isActive: b.isActive } : {}),
      ...(b.isSupportLink !== undefined ? { isSupportLink: b.isSupportLink } : {}),
      ...(b.introText !== undefined ? { introText: b.introText } : {}),
      ...(b.ctaLabel !== undefined ? { ctaLabel: b.ctaLabel } : {}),
      ...(b.ctaUrl !== undefined ? { ctaUrl: b.ctaUrl } : {}),
      ...(b.supportEmail !== undefined ? { supportEmail: b.supportEmail } : {}),
      ...(b.supportHours !== undefined ? { supportHours: b.supportHours } : {}),
      ...(b.order !== undefined ? { order: b.order } : {}),
    },
  });

  return NextResponse.json({ data: { ok: true } });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("chatbot", "delete");
  if (error) return error;
  const { id } = await params;

  await prisma.chatbotCategory.delete({ where: { id } }).catch(() => null);

  return NextResponse.json({ data: { ok: true } });
}
