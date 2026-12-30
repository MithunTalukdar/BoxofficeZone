import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const bodySchema = z.object({
  categoryId: z.string().trim().min(1),
  question: z.string().trim().min(1).max(300),
  answer: z.string().trim().min(1).max(4000),
  isActive: z.boolean().optional(),
});

export async function POST(req: Request) {
  const { error } = await requireChannelPermission("chatbot", "edit");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  const category = await prisma.chatbotCategory.findUnique({ where: { id: b.categoryId } });
  if (!category) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Category not found." } }, { status: 404 });
  }

  const maxOrder = await prisma.chatbotQuestion.aggregate({
    _max: { order: true },
    where: { categoryId: b.categoryId },
  });

  const created = await prisma.chatbotQuestion.create({
    data: {
      categoryId: b.categoryId,
      question: b.question,
      answer: b.answer,
      isActive: b.isActive ?? true,
      order: (maxOrder._max.order ?? -1) + 1,
    },
  });

  return NextResponse.json({ data: { id: created.id } });
}
