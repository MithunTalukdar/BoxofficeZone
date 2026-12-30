import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const patchSchema = z.object({
  question: z.string().trim().min(1).max(300).optional(),
  answer: z.string().trim().min(1).max(4000).optional(),
  isActive: z.boolean().optional(),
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

  const existing = await prisma.chatbotQuestion.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Question not found." } }, { status: 404 });
  }

  await prisma.chatbotQuestion.update({
    where: { id },
    data: {
      ...(b.question !== undefined ? { question: b.question } : {}),
      ...(b.answer !== undefined ? { answer: b.answer } : {}),
      ...(b.isActive !== undefined ? { isActive: b.isActive } : {}),
      ...(b.order !== undefined ? { order: b.order } : {}),
    },
  });

  return NextResponse.json({ data: { ok: true } });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("chatbot", "delete");
  if (error) return error;
  const { id } = await params;

  await prisma.chatbotQuestion.delete({ where: { id } }).catch(() => null);

  return NextResponse.json({ data: { ok: true } });
}
